"use client";

import type { ModelInfo } from "@/lib/types";
import Link from "next/link";

interface HeaderProps {
  apiKey: string;
  setApiKey: (key: string) => void;
  useDemoKey: boolean;
  setUseDemoKey: (use: boolean) => void;
  models: ModelInfo[];
  selectedModel: string;
  setSelectedModel: (model: string) => void;
  onLoadModels: () => void;
  modelsLoading: boolean;
  modelsError: string;
}

export default function Header({
  apiKey,
  setApiKey,
  useDemoKey,
  setUseDemoKey,
  models,
  selectedModel,
  setSelectedModel,
  onLoadModels,
  modelsLoading,
  modelsError,
}: HeaderProps) {
  return (
    <header className="border-b border-border bg-card px-4 py-2.5">
      <div className="flex items-center gap-4 flex-wrap">
        {/* ── App Title ───────────────────────────────────── */}
        <Link href="/" className="flex items-center gap-2 shrink-0 mr-2">
          <div className="w-7 h-7 rounded bg-foreground flex items-center justify-center">
            <span className="text-background font-bold text-sm font-mono">&lt;/&gt;</span>
          </div>
          <h1 className="text-lg font-semibold tracking-tight">CodeLens</h1>
        </Link>

        {/* ── BYOK Input ──────────────────────────────────── */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={useDemoKey}
              onChange={(e) => setUseDemoKey(e.target.checked)}
              className="accent-foreground w-3.5 h-3.5"
            />
            Demo Key
          </label>

          {!useDemoKey && (
            <input
              type="password"
              placeholder="Paste your Gemini API Key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="bg-background border border-border rounded px-2 py-1 text-xs font-mono flex-1 min-w-[180px] max-w-[300px] placeholder:text-muted-foreground focus:outline-none focus:border-muted-foreground transition-colors"
            />
          )}

          <button
            onClick={onLoadModels}
            disabled={modelsLoading}
            className="shrink-0 px-3 py-1 text-xs font-medium rounded border border-border bg-background hover:bg-muted transition-colors disabled:opacity-50"
          >
            {modelsLoading ? "Loading…" : "Load Models"}
          </button>

          {/* ── Model Picker ──────────────────────────────── */}
          {models.length > 0 && (
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="bg-background border border-border rounded px-2 py-1 text-xs font-mono max-w-[220px] focus:outline-none focus:border-muted-foreground"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id}
                </option>
              ))}
            </select>
          )}

          {modelsError && (
            <span className="text-xs text-destructive truncate max-w-[200px]">
              {modelsError}
            </span>
          )}
        </div>

        {/* ── Docs Link ───────────────────────────────────── */}
        <Link
          href="/docs"
          className="shrink-0 px-3 py-1 text-xs font-medium rounded border border-border hover:bg-muted transition-colors"
        >
          API Docs
        </Link>
      </div>
    </header>
  );
}
