"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import type { CodeExplanation, ModelInfo, WebhookResult } from "@/lib/types";
import { detectProvider } from "@/lib/ai-provider";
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
  // ─── Settings State ─────────────────────────────────────────────────
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [useDemoKey, setUseDemoKey] = useState(true);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState("");

  // Dynamically detect provider based on key prefix & custom baseUrl
  const detectedProvider = useMemo(() => {
    if (useDemoKey) return "Gemini";
    return detectProvider(apiKey, baseUrl).provider;
  }, [apiKey, baseUrl, useDemoKey]);

  // Load saved settings from localStorage on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const savedKey = localStorage.getItem("codelens_api_key");
        const savedBaseUrl = localStorage.getItem("codelens_base_url");
        const savedDemo = localStorage.getItem("codelens_use_demo");

        if (savedKey) setApiKey(savedKey);
        if (savedBaseUrl) setBaseUrl(savedBaseUrl);
        if (savedDemo !== null) setUseDemoKey(savedDemo === "true");
        else if (savedKey) setUseDemoKey(false);
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleApiKeyChange = (key: string) => {
    setApiKey(key);
    try {
      if (key) {
        localStorage.setItem("codelens_api_key", key);
      } else {
        localStorage.removeItem("codelens_api_key");
      }
    } catch {}
  };

  const handleBaseUrlChange = (url: string) => {
    setBaseUrl(url);
    try {
      if (url) {
        localStorage.setItem("codelens_base_url", url);
      } else {
        localStorage.removeItem("codelens_base_url");
      }
    } catch {}
  };

  const handleUseDemoKeyChange = (use: boolean) => {
    setUseDemoKey(use);
    try {
      localStorage.setItem("codelens_use_demo", String(use));
    } catch {}
  };

  // ─── Input State ────────────────────────────────────────────────────
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("Auto-detect");
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("Intermediate");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [showWebhook, setShowWebhook] = useState(false);

  // ─── Output State ───────────────────────────────────────────────────
  const [result, setResult] = useState<CodeExplanation | null>(null);
  const [webhookResult, setWebhookResult] = useState<WebhookResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ─── Load Models ────────────────────────────────────────────────────
  const loadModels = useCallback(async () => {
    setModelsLoading(true);
    setModelsError("");
    try {
      const res = await fetch("/api/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: useDemoKey ? undefined : apiKey || undefined,
          baseUrl: useDemoKey ? undefined : baseUrl || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load models");

      const fetchedModels: ModelInfo[] = data.models ?? [];
      setModels(fetchedModels);

      if (fetchedModels.length > 0) {
        // Keep current model if still valid, otherwise pick first
        const exists = fetchedModels.some((m) => m.id === selectedModel);
        if (!exists) {
          setSelectedModel(fetchedModels[0].id);
        }
      }
    } catch (err) {
      setModelsError(
        err instanceof Error ? err.message : "Failed to load models"
      );
    } finally {
      setModelsLoading(false);
    }
  }, [apiKey, baseUrl, useDemoKey, selectedModel]);

  // ─── Explain Code ───────────────────────────────────────────────────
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
          ...(useDemoKey ? {} : { "x-provider-api-key": apiKey }),
          ...(useDemoKey || !baseUrl ? {} : { "x-provider-base-url": baseUrl }),
        },
        body: JSON.stringify({
          code,
          language,
          level,
          model: selectedModel || undefined,
          apiKey: useDemoKey ? undefined : apiKey || undefined,
          baseUrl: useDemoKey ? undefined : baseUrl || undefined,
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
  }, [code, language, level, selectedModel, apiKey, baseUrl, useDemoKey, webhookUrl]);

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100">
      <Header
        apiKey={apiKey}
        setApiKey={handleApiKeyChange}
        useDemoKey={useDemoKey}
        setUseDemoKey={handleUseDemoKeyChange}
        baseUrl={baseUrl}
        setBaseUrl={handleBaseUrlChange}
        detectedProvider={detectedProvider}
        models={models}
        selectedModel={selectedModel}
        setSelectedModel={setSelectedModel}
        onLoadModels={loadModels}
        modelsLoading={modelsLoading}
        modelsError={modelsError}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* ── Left Pane ─────────────────────────────────────────── */}
        <div className="w-full lg:w-[450px] xl:w-[500px] border-r border-zinc-800 flex flex-col shrink-0">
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
        <div className="flex-1 overflow-auto bg-zinc-950">
          <ResultTabs result={result} loading={loading} />
        </div>
      </div>
    </div>
  );
}
