"use client";

import type { WebhookResult } from "@/lib/types";

interface CodeInputProps {
  code: string;
  setCode: (code: string) => void;
  language: string;
  setLanguage: (lang: string) => void;
  languages: string[];
  level: string;
  setLevel: (level: string) => void;
  levels: string[];
  webhookUrl: string;
  setWebhookUrl: (url: string) => void;
  showWebhook: boolean;
  setShowWebhook: (show: boolean) => void;
  onExplain: () => void;
  loading: boolean;
  error: string;
  webhookResult: WebhookResult | null;
}

export default function CodeInput({
  code,
  setCode,
  language,
  setLanguage,
  languages,
  level,
  setLevel,
  levels,
  webhookUrl,
  setWebhookUrl,
  showWebhook,
  setShowWebhook,
  onExplain,
  loading,
  error,
  webhookResult,
}: CodeInputProps) {
  const charCount = code.length;
  const charOverLimit = charCount > 15_000;

  return (
    <div className="flex flex-col h-full p-4 gap-3">
      {/* ── Code Textarea ──────────────────────────────────── */}
      <div className="flex-1 relative min-h-0">
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Paste your code here…"
          spellCheck={false}
          className="code-input w-full h-full bg-background border border-border rounded-lg p-3 text-sm resize-none placeholder:text-muted-foreground focus:outline-none focus:border-muted-foreground transition-colors leading-relaxed"
        />
        <span
          className={`absolute bottom-2 right-3 text-[10px] ${
            charOverLimit ? "text-destructive" : "text-muted-foreground"
          }`}
        >
          {charCount.toLocaleString()} / 15,000
        </span>
      </div>

      {/* ── Selectors Row ──────────────────────────────────── */}
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
            Language
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full bg-background border border-border rounded px-2 py-1.5 text-xs font-mono focus:outline-none focus:border-muted-foreground"
          >
            {languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
            Depth
          </label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="w-full bg-background border border-border rounded px-2 py-1.5 text-xs font-mono focus:outline-none focus:border-muted-foreground"
          >
            {levels.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Webhook (Collapsible) ──────────────────────────── */}
      <div>
        <button
          onClick={() => setShowWebhook(!showWebhook)}
          className="text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
        >
          <span className="inline-block transition-transform" style={{ transform: showWebhook ? "rotate(90deg)" : "rotate(0deg)" }}>
            ▸
          </span>
          Webhook URL (optional)
        </button>
        {showWebhook && (
          <input
            type="url"
            placeholder="https://example.com/webhook"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            className="mt-1 w-full bg-background border border-border rounded px-2 py-1.5 text-xs font-mono placeholder:text-muted-foreground focus:outline-none focus:border-muted-foreground"
          />
        )}
      </div>

      {/* ── Error ──────────────────────────────────────────── */}
      {error && (
        <div className="text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded px-3 py-2">
          {error}
        </div>
      )}

      {/* ── Webhook Result ─────────────────────────────────── */}
      {webhookResult && (
        <div
          className={`text-xs rounded px-3 py-2 border ${
            webhookResult.delivered
              ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
              : "text-amber-400 bg-amber-500/10 border-amber-500/20"
          }`}
        >
          Webhook: {webhookResult.delivered ? "Delivered" : "Failed"}
          {webhookResult.statusCode && ` (${webhookResult.statusCode})`}
          {webhookResult.error && ` — ${webhookResult.error}`}
        </div>
      )}

      {/* ── Submit ─────────────────────────────────────────── */}
      <button
        onClick={onExplain}
        disabled={loading || charOverLimit || code.trim().length === 0}
        className="w-full py-2.5 rounded-lg bg-foreground text-background text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <span className="inline-block w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin" />
            Analyzing…
          </>
        ) : (
          "Explain Code"
        )}
      </button>
    </div>
  );
}
