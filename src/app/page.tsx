"use client";

import { useState, useCallback, useEffect } from "react";
import type { CodeExplanation, ModelInfo, WebhookResult } from "@/lib/types";
import Header from "@/components/Header";
import CodeInput from "@/components/CodeInput";
import ResultTabs from "@/components/ResultTabs";

const LANGUAGES = [
  "Auto-detect",
  "Python",
  "JavaScript",
  "TypeScript",
  "C++",
  "Java",
  "SQL",
  "Go",
];
const LEVELS = ["Beginner", "Intermediate", "Deep Dive"] as const;

export default function HomePage() {
  // ─── Settings state ─────────────────────────────────────────────────
  const [apiKey, setApiKey] = useState("");
  const [useDemoKey, setUseDemoKey] = useState(true);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState("");

  // Load saved API key from localStorage on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const savedKey = localStorage.getItem("codelens_gemini_api_key");
        if (savedKey) {
          setApiKey(savedKey);
          setUseDemoKey(false);
        }
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleApiKeyChange = (key: string) => {
    setApiKey(key);
    try {
      if (key) {
        localStorage.setItem("codelens_gemini_api_key", key);
      } else {
        localStorage.removeItem("codelens_gemini_api_key");
      }
    } catch {}
  };

  // ─── Input state ────────────────────────────────────────────────────
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("Auto-detect");
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("Intermediate");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [showWebhook, setShowWebhook] = useState(false);

  // ─── Output state ───────────────────────────────────────────────────
  const [result, setResult] = useState<CodeExplanation | null>(null);
  const [webhookResult, setWebhookResult] = useState<WebhookResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ─── Load models ────────────────────────────────────────────────────
  const loadModels = useCallback(async () => {
    setModelsLoading(true);
    setModelsError("");
    try {
      const res = await fetch("/api/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: useDemoKey ? undefined : apiKey || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load models");
      setModels(data.models ?? []);
      if (data.models?.length > 0 && !selectedModel) {
        // Default to gemini-2.0-flash if available
        const flash = data.models.find(
          (m: ModelInfo) => m.id === "gemini-2.0-flash"
        );
        setSelectedModel(flash ? flash.id : data.models[0].id);
      }
    } catch (err) {
      setModelsError(err instanceof Error ? err.message : "Failed to load models");
    } finally {
      setModelsLoading(false);
    }
  }, [apiKey, useDemoKey, selectedModel]);

  // ─── Explain code ───────────────────────────────────────────────────
  const handleExplain = useCallback(async () => {
    if (!code.trim()) {
      setError("Please paste some code to analyze.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    setWebhookResult(null);

    try {
      const res = await fetch("/api/v1/explain", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": "dev-key-123",
          ...(useDemoKey ? {} : { "x-gemini-api-key": apiKey }),
        },
        body: JSON.stringify({
          code,
          language,
          level,
          model: selectedModel || undefined,
          webhookUrl: webhookUrl || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Explanation failed");

      // Separate webhook result from explanation
      const { webhook, ...explanation } = data;
      setResult(explanation as CodeExplanation);
      if (webhook) setWebhookResult(webhook as WebhookResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [code, language, level, selectedModel, apiKey, useDemoKey, webhookUrl]);

  return (
    <div className="flex flex-col h-screen">
      <Header
        apiKey={apiKey}
        setApiKey={handleApiKeyChange}
        useDemoKey={useDemoKey}
        setUseDemoKey={setUseDemoKey}
        models={models}
        selectedModel={selectedModel}
        setSelectedModel={setSelectedModel}
        onLoadModels={loadModels}
        modelsLoading={modelsLoading}
        modelsError={modelsError}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* ── Left Pane ─────────────────────────────────────────── */}
        <div className="w-full lg:w-[420px] xl:w-[480px] border-r border-border flex flex-col shrink-0">
          <CodeInput
            code={code}
            setCode={setCode}
            language={language}
            setLanguage={setLanguage}
            languages={LANGUAGES}
            level={level}
            setLevel={(l) => setLevel(l as (typeof LEVELS)[number])}
            levels={[...LEVELS]}
            webhookUrl={webhookUrl}
            setWebhookUrl={setWebhookUrl}
            showWebhook={showWebhook}
            setShowWebhook={setShowWebhook}
            onExplain={handleExplain}
            loading={loading}
            error={error}
            webhookResult={webhookResult}
          />
        </div>

        {/* ── Right Pane ────────────────────────────────────────── */}
        <div className="flex-1 overflow-auto">
          <ResultTabs result={result} loading={loading} />
        </div>
      </div>
    </div>
  );
}
