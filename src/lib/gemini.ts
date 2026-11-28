import { GoogleGenAI, Type } from "@google/genai";
import type { CodeExplanation, ExplainRequest } from "./types";

/**
 * The JSON schema that Gemini must conform to for structured output.
 */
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
            description: "Line number or line range ONLY (e.g. 'Line 1', 'Lines 3-4'). NEVER put code in this field.",
          },
          codeSnippet: {
            type: Type.STRING,
            description: "The exact original code from those lines, preserving exact casing, indentation, and formatting.",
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

/**
 * Builds the system instruction prompt based on the depth level.
 */
function buildSystemPrompt(language: string, level: string): string {
  const depthGuide: Record<string, string> = {
    Beginner:
      "Explain as if teaching someone who is new to programming. Use simple language, avoid jargon, and focus on what each part does in plain terms. Key concepts should cover foundational ideas.",
    Intermediate:
      "Explain for someone comfortable with programming basics. Include design patterns, standard library usage, and idiomatic practices. Key concepts should cover intermediate topics.",
    "Deep Dive":
      "Provide expert-level analysis. Cover edge cases, performance implications, memory management, concurrency concerns, and advanced patterns. Key concepts should cover advanced computer science topics.",
  };

  return `You are CodeLens, an expert programming tutor and code analyst.

Analyze the provided ${language} code and return a structured JSON explanation.

Depth level: ${level}
${depthGuide[level] ?? depthGuide["Intermediate"]}

Rules:
- The "summary" should be 1-3 sentences capturing what the code accomplishes.
- "lineByLine" should group logically related lines together:
  * "lines": MUST ONLY be the line number or range (e.g., "Line 1", "Lines 3-4", "Lines 10-15"). NEVER put code itself in "lines".
  * "codeSnippet": MUST be the exact original code from those lines, preserving exact casing, indentation, and formatting.
  * "explanation": Clear, concise breakdown of what this specific section of code does.
- "complexity" must assess time and space complexity with Big-O notation where applicable.
- "keyConcepts" should list 3-8 concepts relevant to the code at the chosen depth.
- "improvements" should list 2-6 actionable suggestions for better code quality, performance, or readability.
- Be precise, accurate, and helpful.`;
}

/**
 * Normalizes parsed model output to guarantee well-formed lines, codeSnippets,
 * and explanation fields even if models omit fields or swap lines and code.
 */
function normalizeExplanation(
  raw: Partial<CodeExplanation>,
  originalCode: string
): CodeExplanation {
  const origLines = originalCode.split(/\r?\n/);

  const normalizedLineByLine = (raw.lineByLine || []).map((item, index) => {
    let lines = (item.lines || "").trim();
    let codeSnippet = (item.codeSnippet || "").trim();
    const explanation = (item.explanation || "").trim();

    // Check if `lines` accidentally contains code instead of a line reference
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

    // If codeSnippet is still empty, attempt to extract it from the original code using `lines`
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

    // Clean up `lines` label into a clean, uniform badge (e.g. "Line 1" or "Lines 3-4")
    if (/^\d+$/.test(lines)) {
      lines = `Line ${lines}`;
    } else if (/^\d+\s*[-–]\s*\d+$/.test(lines)) {
      lines = `Lines ${lines.replace(/\s+/g, "")}`;
    } else if (/^line\s*\d+/i.test(lines)) {
      lines = lines.replace(/^line\s*/i, "Line ");
    } else if (/^lines\s*\d+/i.test(lines)) {
      lines = lines.replace(/^lines\s*/i, "Lines ");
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

/**
 * Safely extracts and parses JSON from raw model output, resilient to
 * markdown code blocks, preamble, and trailing text.
 */
function parseStructuredJson<T>(rawText: string): T {
  // 1. Strip markdown code fences (```json or ```)
  let cleaned = rawText.trim();
  cleaned = cleaned.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();

  // 2. Extract JSON substring from the first '{' to the last '}'
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
    throw new Error("No valid JSON object found in model response");
  }

  const jsonSubstring = cleaned.slice(firstBrace, lastBrace + 1);
  return JSON.parse(jsonSubstring) as T;
}

/**
 * Calls Gemini to explain code. Returns structured CodeExplanation.
 */
export async function explainCode(
  request: ExplainRequest
): Promise<CodeExplanation> {
  const { code, language, level, model, apiKey } = request;

  // Validate inputs
  if (!code || code.trim().length === 0) {
    throw new InputValidationError("Code input cannot be empty");
  }
  if (code.length > 15_000) {
    throw new InputValidationError(
      "Code exceeds the 15,000 character limit. Please submit a shorter snippet."
    );
  }

  const resolvedKey = apiKey || process.env.GEMINI_API_KEY;
  if (!resolvedKey) {
    throw new InputValidationError(
      "No Gemini API key available. Provide your own key or configure the server default."
    );
  }

  const ai = new GoogleGenAI({ apiKey: resolvedKey });
  const resolvedModel = model || "gemini-2.0-flash";
  const isGemini = resolvedModel.startsWith("gemini-");

  // Only pass responseMimeType / responseSchema for Gemini models (Gemma doesn't strictly support JSON mode)
  const config = {
    systemInstruction: buildSystemPrompt(language, level),
    temperature: 0.3,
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

/**
 * Lists available Gemini models that support generateContent.
 */
export async function listModels(
  apiKey?: string
): Promise<{ id: string; displayName: string; description: string }[]> {
  const resolvedKey = apiKey || process.env.GEMINI_API_KEY;
  if (!resolvedKey) {
    throw new InputValidationError(
      "No Gemini API key available. Provide your own key or configure the server default."
    );
  }

  const ai = new GoogleGenAI({ apiKey: resolvedKey });
  const result: { id: string; displayName: string; description: string }[] = [];

  const pager = await ai.models.list({ config: { pageSize: 100 } });
  for await (const model of pager) {
    // Filter: only models that support generateContent
    const methods = model.supportedActions ?? [];
    if (!methods.includes("generateContent")) continue;

    // Skip embedding-only or vision-only models by name heuristic
    const name = model.name ?? "";
    if (name.includes("embedding") || name.includes("vision")) continue;

    result.push({
      id: name.replace("models/", ""),
      displayName: model.displayName ?? name,
      description: model.description ?? "",
    });
  }

  return result;
}

// ─── Custom error class for input validation ────────────────────────
export class InputValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InputValidationError";
  }
}
