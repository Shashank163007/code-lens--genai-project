import { GoogleGenAI, Type } from "@google/genai";
import type {
  CodeExplanation,
  ExplainRequest,
  ModelInfo,
  ProviderName,
} from "./types";

// ─── Custom error class for validation ──────────────────────────────
export class InputValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InputValidationError";
  }
}

// ─── Provider Detection ─────────────────────────────────────────────
export interface DetectedProvider {
  provider: ProviderName;
  baseUrl?: string;
  apiKey: string;
}

export function detectProvider(
  apiKey?: string,
  customBaseUrl?: string
): DetectedProvider {
  const cleanBaseUrl = customBaseUrl?.trim().replace(/\/+$/, "");

  // If a custom base URL is explicitly supplied, treat as Custom (or OpenAI-compatible)
  if (cleanBaseUrl) {
    return {
      provider: "Custom",
      baseUrl: cleanBaseUrl,
      apiKey: apiKey?.trim() || "",
    };
  }

  const trimmedKey = (apiKey || "").trim();

  // 1. Google Gemini (AIza... or AQ....)
  if (trimmedKey.startsWith("AIza") || trimmedKey.startsWith("AQ.")) {
    return { provider: "Gemini", apiKey: trimmedKey };
  }

  // 2. Groq (gsk_...)
  if (trimmedKey.startsWith("gsk_")) {
    return {
      provider: "Groq",
      baseUrl: "https://api.groq.com/openai/v1",
      apiKey: trimmedKey,
    };
  }

  // 3. xAI Grok (xai-...)
  if (trimmedKey.startsWith("xai-")) {
    return {
      provider: "xAI",
      baseUrl: "https://api.x.ai/v1",
      apiKey: trimmedKey,
    };
  }

  // 4. OpenRouter (sk-or-...)
  if (trimmedKey.startsWith("sk-or-")) {
    return {
      provider: "OpenRouter",
      baseUrl: "https://openrouter.ai/api/v1",
      apiKey: trimmedKey,
    };
  }

  // 5. NVIDIA NIM (nvapi-...)
  if (trimmedKey.startsWith("nvapi-")) {
    return {
      provider: "NVIDIA",
      baseUrl: "https://integrate.api.nvidia.com/v1",
      apiKey: trimmedKey,
    };
  }

  // 6. OpenAI (sk-...)
  if (trimmedKey.startsWith("sk-")) {
    return {
      provider: "OpenAI",
      baseUrl: "https://api.openai.com/v1",
      apiKey: trimmedKey,
    };
  }

  // 7. Default Fallback -> Demo Key (Gemini via GEMINI_API_KEY)
  const defaultKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!trimmedKey && defaultKey) {
    return { provider: "Gemini", apiKey: defaultKey };
  }

  // If user provided a key with unknown prefix, mark as Custom without baseUrl
  if (trimmedKey) {
    return {
      provider: "Custom",
      baseUrl: "",
      apiKey: trimmedKey,
    };
  }

  return { provider: "Gemini", apiKey: "" };
}

// ─── Gemini Schema ──────────────────────────────────────────────────
const explanationSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "Concise high-level overview of what the code does",
    },
    lineByLine: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          lines: {
            type: Type.STRING,
            description:
              "Line number or line range ONLY (e.g. 'Line 1', 'Lines 3-4'). NEVER put code in this field.",
          },
          codeSnippet: {
            type: Type.STRING,
            description:
              "The exact original code from those lines, preserving exact casing, indentation, and formatting.",
          },
          explanation: {
            type: Type.STRING,
            description: "What this specific section of code does",
          },
        },
        required: ["lines", "codeSnippet", "explanation"],
      },
    },
    complexity: {
      type: Type.OBJECT,
      properties: {
        time: { type: Type.STRING, description: "Time complexity" },
        space: { type: Type.STRING, description: "Space complexity" },
        explanation: {
          type: Type.STRING,
          description: "Explanation of complexity analysis",
        },
      },
      required: ["time", "space", "explanation"],
    },
    keyConcepts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          concept: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ["concept", "description"],
      },
    },
    improvements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Actionable refactoring, bug-fix, or best-practice tips",
    },
  },
  required: ["summary", "lineByLine", "complexity", "keyConcepts", "improvements"],
};

// ─── System Prompt Builder ──────────────────────────────────────────
export function buildSystemPrompt(language: string, level: string): string {
  const depthGuide: Record<string, string> = {
    Beginner:
      "Explain as if teaching someone who is new to programming. Use simple language, avoid jargon, and focus on what each part does in plain terms. Key concepts should cover foundational ideas.",
    Intermediate:
      "Explain for someone comfortable with programming basics. Include design patterns, standard library usage, and idiomatic practices. Key concepts should cover intermediate topics.",
    "Deep Dive":
      "Provide expert-level analysis. Cover edge cases, performance implications, memory management, concurrency concerns, and advanced patterns. Key concepts should cover advanced computer science topics.",
  };

  return `You are CodeLens, an expert programming tutor and code analyst.

Analyze the provided ${language} code and return a strictly valid JSON object matching the exact structure below.

Depth level: ${level}
${depthGuide[level] ?? depthGuide["Intermediate"]}

Expected JSON schema structure:
{
  "summary": "1-3 concise sentences capturing what the code accomplishes.",
  "lineByLine": [
    {
      "lines": "Line 1" or "Lines 3-5",
      "codeSnippet": "exact original code from those lines preserving exact casing and indentation",
      "explanation": "clear breakdown of what this specific section of code does"
    }
  ],
  "complexity": {
    "time": "e.g. O(n)",
    "space": "e.g. O(1)",
    "explanation": "Clear explanation of time and space complexity."
  },
  "keyConcepts": [
    { "concept": "Concept Name", "description": "Brief explanation" }
  ],
  "improvements": [
    "Actionable tip 1",
    "Actionable tip 2"
  ]
}

CRITICAL RULES:
- In "lineByLine":
  * "lines": MUST ONLY be the line number or range (e.g. "Line 1", "Lines 3-4", "Lines 10-15"). NEVER put code itself in "lines".
  * "codeSnippet": MUST be the exact original code from those lines, preserving exact casing, indentation, and formatting.
  * "explanation": Concise, clear breakdown.
- Return ONLY the raw JSON object. Do not include markdown code fences (\`\`\`json), greetings, or extra prose.`;
}

// ─── Resilient JSON Extractor & Parser ──────────────────────────────
export function parseStructuredJson<T>(rawText: string): T {
  let cleaned = rawText.trim();

  // Strip markdown fences
  cleaned = cleaned.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();

  // Find boundaries of outer JSON object
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
    throw new Error("No valid JSON object found in model response");
  }

  const jsonSubstring = cleaned.slice(firstBrace, lastBrace + 1);
  return JSON.parse(jsonSubstring) as T;
}

// ─── Fallback Normalizer ────────────────────────────────────────────
export function normalizeExplanation(
  raw: Partial<CodeExplanation>,
  originalCode: string
): CodeExplanation {
  const origLines = originalCode.split(/\r?\n/);

  const normalizedLineByLine = (raw.lineByLine || []).map((item, index) => {
    let lines = (item.lines || "").trim();
    let codeSnippet = (item.codeSnippet || "").trim();
    const explanation = (item.explanation || "").trim();

    // Check if `lines` contains code instead of a line reference
    const looksLikeCode =
      lines.includes("\n") ||
      lines.includes(";") ||
      lines.includes("{") ||
      lines.includes("}") ||
      lines.includes("def ") ||
      lines.includes("function") ||
      lines.includes("class ") ||
      lines.includes("return ") ||
      lines.includes("import ") ||
      (lines.length > 30 && !lines.toLowerCase().startsWith("line"));

    if (looksLikeCode && !codeSnippet) {
      codeSnippet = lines;
      lines = `Section ${index + 1}`;
    }

    // If codeSnippet is still empty, attempt to extract it from originalCode using `lines`
    if (!codeSnippet && lines) {
      const rangeMatch = lines.match(/(\d+)\s*[-–to]+\s*(\d+)/i);
      const singleMatch = lines.match(/(\d+)/);

      if (rangeMatch) {
        const start = parseInt(rangeMatch[1], 10);
        const end = parseInt(rangeMatch[2], 10);
        if (start >= 1 && end >= start && start <= origLines.length) {
          codeSnippet = origLines
            .slice(start - 1, Math.min(end, origLines.length))
            .join("\n");
        }
      } else if (singleMatch) {
        const lineNum = parseInt(singleMatch[1], 10);
        if (lineNum >= 1 && lineNum <= origLines.length) {
          codeSnippet = origLines[lineNum - 1] || "";
        }
      }
    }

    // Format `lines` into a clean badge e.g. "Line 1" or "Lines 1-2" (no accidental "Line s" typos)
    const rangeMatch = lines.match(/(\d+)\s*[-–to]+\s*(\d+)/i);
    const singleMatch = lines.match(/(\d+)/);

    if (rangeMatch) {
      lines = `Lines ${rangeMatch[1]}-${rangeMatch[2]}`;
    } else if (singleMatch) {
      lines = `Line ${singleMatch[1]}`;
    } else if (!lines) {
      lines = `Section ${index + 1}`;
    }

    return {
      lines,
      codeSnippet,
      explanation,
    };
  });

  return {
    summary: raw.summary || "Code analysis completed.",
    lineByLine: normalizedLineByLine,
    complexity: {
      time: raw.complexity?.time || "N/A",
      space: raw.complexity?.space || "N/A",
      explanation:
        raw.complexity?.explanation || "No complexity details provided.",
    },
    keyConcepts: Array.isArray(raw.keyConcepts) ? raw.keyConcepts : [],
    improvements: Array.isArray(raw.improvements) ? raw.improvements : [],
  };
}

// ─── Usable-Model Filtering & Sorting ───────────────────────────────

const GEMINI_PRIORITY: Record<string, number> = {
  "gemini-2.5-flash": 110,
  "gemini-2.5-pro": 105,
  "gemini-2.0-flash": 100,
  "gemini-2.0-flash-lite": 95,
  "gemini-2.0-pro": 90,
  "gemini-1.5-flash": 80,
  "gemini-1.5-pro": 75,
};

const OPENAI_PRIORITY: Record<string, number> = {
  "gpt-4o": 100,
  "gpt-4o-mini": 95,
  "o3-mini": 90,
  "o1": 85,
  "o1-mini": 80,
  "gpt-4-turbo": 75,
  "gpt-3.5-turbo": 70,
};

const GROQ_PRIORITY: Record<string, number> = {
  "llama-3.3-70b-versatile": 100,
  "llama-3.1-8b-instant": 95,
  "llama-3.1-70b-versatile": 90,
  "mixtral-8x7b-32768": 80,
  "gemma2-9b-it": 75,
};

const XAI_PRIORITY: Record<string, number> = {
  "grok-2-latest": 100,
  "grok-2": 95,
  "grok-beta": 90,
};

const NVIDIA_PRIORITY: Record<string, number> = {
  "meta/llama-3.3-70b-instruct": 100,
  "deepseek-ai/deepseek-r1": 95,
  "meta/llama-3.1-70b-instruct": 90,
  "meta/llama-3.1-8b-instruct": 85,
  "mistralai/mistral-large-2-instruct": 80,
  "nvidia/llama-3.1-nemotron-70b-instruct": 75,
};

const EXCLUDED_PATTERNS = [
  "embed",
  "whisper",
  "tts",
  "dall-e",
  "imagine",
  "image",
  "video",
  "audio",
  "moderation",
  "realtime",
  "transcribe",
  "guard",
  "babbage",
  "davinci",
  "search",
  "aqa",
  "imagen",
  "veo",
  "robotics",
];

// ─── List Models Unified ────────────────────────────────────────────
export async function listModelsUnified(
  apiKey?: string,
  customBaseUrl?: string
): Promise<{ provider: ProviderName; models: ModelInfo[] }> {
  const detected = detectProvider(apiKey, customBaseUrl);
  const resolvedKey = detected.apiKey;

  if (!resolvedKey) {
    throw new InputValidationError(
      "No API key provided and no default server key configured."
    );
  }

  // If the key prefix is unknown and no custom base URL was entered
  if (detected.provider === "Custom" && !detected.baseUrl) {
    throw new InputValidationError(
      "Unrecognized API key prefix. If you are using a custom or self-hosted provider (like Ollama, vLLM, or LM Studio), please click the gear icon (⚙) in the top bar to set your Custom Base URL."
    );
  }

  // ── Gemini ────────────────────────────────────────────────────────
  if (detected.provider === "Gemini") {
    const ai = new GoogleGenAI({ apiKey: resolvedKey });
    const models: ModelInfo[] = [];

    const pager = await ai.models.list({ config: { pageSize: 100 } });
    for await (const m of pager) {
      const methods = m.supportedActions ?? [];
      if (!methods.includes("generateContent")) continue;

      const id = (m.name ?? "").replace("models/", "");
      const lowerId = id.toLowerCase();

      // Exclude non-text/deprecated
      if (
        EXCLUDED_PATTERNS.some((pat) => lowerId.includes(pat)) ||
        lowerId.includes("1.0") ||
        lowerId.includes("vision")
      ) {
        continue;
      }

      models.push({
        id,
        displayName: m.displayName || id,
        description: m.description || "",
      });
    }

    // Sort by priority
    models.sort((a, b) => {
      const scoreA = GEMINI_PRIORITY[a.id] || 0;
      const scoreB = GEMINI_PRIORITY[b.id] || 0;
      return scoreB - scoreA;
    });

    return { provider: "Gemini", models };
  }

  // ── OpenAI-Compatible (Groq, xAI, OpenRouter, OpenAI, Custom) ─────
  const baseUrl = detected.baseUrl || "https://api.openai.com/v1";
  const url = `${baseUrl}/models`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${resolvedKey}`,
      ...(detected.provider === "OpenRouter"
        ? {
            "HTTP-Referer": "https://codelens.dev",
            "X-Title": "CodeLens",
          }
        : {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Failed to fetch models from ${detected.provider} (${response.status}): ${errorText}`
    );
  }

  const data = await response.json();
  const rawList: Array<{ id: string; name?: string; description?: string }> =
    Array.isArray(data.data)
      ? data.data
      : Array.isArray(data)
      ? data
      : [];

  const models: ModelInfo[] = [];
  for (const m of rawList) {
    const id = m.id;
    if (!id) continue;
    const lowerId = id.toLowerCase();

    // Filter out embeddings, audio, vision-only, moderation, etc.
    if (EXCLUDED_PATTERNS.some((pat) => lowerId.includes(pat))) {
      continue;
    }

    models.push({
      id,
      displayName: m.name || id,
      description: m.description || "",
    });
  }

  // Sort by provider priority
  models.sort((a, b) => {
    let scoreA = 0;
    let scoreB = 0;
    if (detected.provider === "Groq") {
      scoreA = GROQ_PRIORITY[a.id] || 0;
      scoreB = GROQ_PRIORITY[b.id] || 0;
    } else if (detected.provider === "xAI") {
      scoreA = XAI_PRIORITY[a.id] || 0;
      scoreB = XAI_PRIORITY[b.id] || 0;
    } else if (detected.provider === "OpenAI") {
      scoreA = OPENAI_PRIORITY[a.id] || 0;
      scoreB = OPENAI_PRIORITY[b.id] || 0;
    } else if (detected.provider === "NVIDIA") {
      scoreA = NVIDIA_PRIORITY[a.id] || 0;
      scoreB = NVIDIA_PRIORITY[b.id] || 0;
    }
    return scoreB - scoreA;
  });

  return { provider: detected.provider, models };
}

// ─── Explain Code Unified ───────────────────────────────────────────
export async function explainCodeUnified(
  request: ExplainRequest
): Promise<CodeExplanation> {
  const { code, language, level, model, apiKey, baseUrl } = request;

  // Validate inputs
  if (!code || code.trim().length === 0) {
    throw new InputValidationError("Code input cannot be empty");
  }
  if (code.length > 15_000) {
    throw new InputValidationError(
      "Code exceeds the 15,000 character limit. Please submit a shorter snippet."
    );
  }

  const detected = detectProvider(apiKey, baseUrl);
  const resolvedKey = detected.apiKey;

  if (!resolvedKey) {
    throw new InputValidationError(
      "No API key provided and no default server key configured. Please provide your API key."
    );
  }

  // If the key prefix is unknown and no custom base URL was entered
  if (detected.provider === "Custom" && !detected.baseUrl) {
    throw new InputValidationError(
      "Unrecognized API key prefix. If you are using a custom or self-hosted provider (like Ollama, vLLM, or LM Studio), please click the gear icon (⚙) in the top bar to set your Custom Base URL."
    );
  }

  // ── Gemini Execution ──────────────────────────────────────────────
  if (detected.provider === "Gemini") {
    const ai = new GoogleGenAI({ apiKey: resolvedKey });
    const resolvedModel = model || "gemini-2.0-flash";
    const isGemini = resolvedModel.startsWith("gemini-");

    const config = {
      systemInstruction: buildSystemPrompt(language, level),
      temperature: 0.2,
      ...(isGemini
        ? {
            responseMimeType: "application/json",
            responseSchema: explanationSchema,
          }
        : {}),
    };

    const response = await ai.models.generateContent({
      model: resolvedModel,
      contents: `Analyze this ${language} code:\n\n\`\`\`${language}\n${code}\n\`\`\`\n\nEnsure you return ONLY valid JSON matching the requested structure without any markdown commentary.`,
      config,
    });

    const text = response.text;
    if (!text) {
      throw new Error("Model returned an empty response");
    }

    const parsed = parseStructuredJson<CodeExplanation>(text);
    return normalizeExplanation(parsed, code);
  }

  // ── OpenAI-Compatible Execution (Groq, xAI, OpenRouter, OpenAI, Custom) ──
  const targetBaseUrl = detected.baseUrl || "https://api.openai.com/v1";
  const completionsUrl = `${targetBaseUrl}/chat/completions`;

  // Fallback model default per provider
  let defaultModel = "gpt-4o-mini";
  if (detected.provider === "Groq") defaultModel = "llama-3.3-70b-versatile";
  else if (detected.provider === "xAI") defaultModel = "grok-2-latest";
  else if (detected.provider === "OpenRouter")
    defaultModel = "meta-llama/llama-3.3-70b-instruct";
  else if (detected.provider === "NVIDIA")
    defaultModel = "meta/llama-3.3-70b-instruct";

  const resolvedModel = model || defaultModel;

  const payload: Record<string, unknown> = {
    model: resolvedModel,
    messages: [
      {
        role: "system",
        content: buildSystemPrompt(language, level),
      },
      {
        role: "user",
        content: `Analyze this ${language} code:\n\n\`\`\`${language}\n${code}\n\`\`\`\n\nReturn strictly valid JSON only.`,
      },
    ],
    temperature: 0.2,
    response_format: { type: "json_object" },
  };

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${resolvedKey}`,
    ...(detected.provider === "OpenRouter"
      ? {
          "HTTP-Referer": "https://codelens.dev",
          "X-Title": "CodeLens",
        }
      : {}),
  };

  let response = await fetch(completionsUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  // If response_format: { type: "json_object" } is rejected by the model, retry without it
  if (!response.ok && response.status === 400) {
    const errText = await response.text();
    if (errText.includes("response_format")) {
      delete payload.response_format;
      response = await fetch(completionsUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
    } else {
      throw new Error(
        `${detected.provider} API error (${response.status}): ${errText}`
      );
    }
  }

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(
      `${detected.provider} API error (${response.status}): ${errText}`
    );
  }

  const completionData = await response.json();
  const rawContent =
    completionData.choices?.[0]?.message?.content ||
    completionData.choices?.[0]?.text;

  if (!rawContent) {
    throw new Error(
      `Model ${resolvedModel} on ${detected.provider} returned an empty response.`
    );
  }

  const parsed = parseStructuredJson<CodeExplanation>(rawContent);
  return normalizeExplanation(parsed, code);
}
