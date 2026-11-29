// ─── Provider & Model Types ──────────────────────────────────────────
export type ProviderName =
  | "Gemini"
  | "Groq"
  | "xAI"
  | "OpenRouter"
  | "OpenAI"
  | "NVIDIA"
  | "Custom";

export interface ProviderConfig {
  provider: ProviderName;
  baseUrl?: string;
  apiKey: string;
}

// ─── Explanation Request ───────────────────────────────────────────────
export interface ExplainRequest {
  code: string;
  language: string;
  level: "Beginner" | "Intermediate" | "Deep Dive";
  model?: string;
  apiKey?: string;
  baseUrl?: string;
  webhookUrl?: string;
}

// ─── Structured Explanation Response ──────────────────────────────────
export interface LineExplanation {
  lines: string;
  codeSnippet: string;
  explanation: string;
}

export interface ComplexityAnalysis {
  time: string;
  space: string;
  explanation: string;
}

export interface KeyConcept {
  concept: string;
  description: string;
}

export interface CodeExplanation {
  summary: string;
  lineByLine: LineExplanation[];
  complexity: ComplexityAnalysis;
  keyConcepts: KeyConcept[];
  improvements: string[];
}

// ─── Model Info ───────────────────────────────────────────────────────
export interface ModelInfo {
  id: string;
  displayName: string;
  description?: string;
}

export interface ModelsResponse {
  provider: ProviderName;
  models: ModelInfo[];
  error?: string;
}

// ─── Webhook Payload ──────────────────────────────────────────────────
export interface WebhookPayload {
  event: string;
  timestamp: string;
  status: string;
  data: CodeExplanation | Record<string, unknown>;
}

export interface WebhookResult {
  delivered: boolean;
  statusCode?: number;
  error?: string;
}

// ─── API Error ────────────────────────────────────────────────────────
export interface ApiError {
  error: string;
  details?: string;
}
