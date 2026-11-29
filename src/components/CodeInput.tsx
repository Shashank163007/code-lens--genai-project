"use client";

import { useRef, useMemo } from "react";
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

const SAMPLE_SNIPPETS: { language: string; name: string; code: string }[] = [
  {
    language: "Python",
    name: "LRU Cache",
    code: `class LRUCache:
    """Least Recently Used (LRU) Cache implementation."""

    def __init__(self, capacity: int):
        self.capacity = capacity
        self.cache: dict[int, int] = {}
        self.usage_order: list[int] = []

    def get(self, key: int) -> int:
        if key not in self.cache:
            return -1
        # Move accessed key to the end of usage order
        self.usage_order.remove(key)
        self.usage_order.append(key)
        return self.cache[key]

    def put(self, key: int, value: int) -> None:
        if key in self.cache:
            self.usage_order.remove(key)
        elif len(self.cache) >= self.capacity:
            # Evict least recently used key
            lru_key = self.usage_order.pop(0)
            del self.cache[lru_key]

        self.cache[key] = value
        self.usage_order.append(key)`,
  },
  {
    language: "TypeScript",
    name: "Binary Search & QuickSort",
    code: `function binarySearch<T>(arr: T[], target: T): number {
  let low = 0;
  let high = arr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}

function quickSort(arr: number[]): number[] {
  if (arr.length <= 1) return arr;
  const pivot = arr[arr.length - 1];
  const left = arr.filter((x, i) => x <= pivot && i < arr.length - 1);
  const right = arr.filter((x) => x > pivot);
  return [...quickSort(left), pivot, ...quickSort(right)];
}`,
  },
];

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
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const charCount = code.length;
  const charOverLimit = charCount > 15_000;

  // Calculate line numbers
  const lineNumbers = useMemo(() => {
    const count = Math.max(1, code.split("\n").length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [code]);

  // Synchronize scroll between gutter and textarea
  const handleScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleLoadSample = (sample: (typeof SAMPLE_SNIPPETS)[0]) => {
    setCode(sample.code);
    setLanguage(sample.language);
  };

  const handleClear = () => {
    setCode("");
  };

  return (
    <div className="flex flex-col h-full p-3.5 gap-3 bg-zinc-950">
      {/* ── Editor Toolbar ─────────────────────────────────── */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold font-mono">
          Code Editor
        </span>

        <div className="flex items-center gap-1.5">
          {/* Load Sample Button */}
          <div className="relative group">
            <button
              type="button"
              onClick={() => handleLoadSample(SAMPLE_SNIPPETS[0])}
              className="px-2 py-0.5 text-[11px] font-mono text-zinc-300 hover:text-white bg-zinc-900 border border-zinc-800 rounded hover:bg-zinc-800 transition-colors"
            >
              Load Sample
            </button>
            <div className="absolute right-0 top-full mt-1 hidden group-hover:flex flex-col bg-zinc-900 border border-zinc-800 rounded shadow-lg z-20 py-1 min-w-[130px]">
              {SAMPLE_SNIPPETS.map((s) => (
                <button
                  key={s.name}
                  onClick={() => handleLoadSample(s)}
                  className="px-3 py-1 text-left text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors"
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          {/* Clear Button */}
          {code && (
            <button
              type="button"
              onClick={handleClear}
              className="px-2 py-0.5 text-[11px] font-mono text-zinc-400 hover:text-zinc-200 bg-zinc-900/60 border border-zinc-800/80 rounded hover:bg-zinc-800 transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* ── Textarea with Line Numbers ─────────────────────── */}
      <div className="flex-1 relative min-h-0 border border-zinc-800 rounded-lg overflow-hidden bg-zinc-950 flex focus-within:border-zinc-700 transition-colors">
        {/* Line Gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-10 py-3 pr-2 select-none text-right font-mono text-xs text-zinc-600 bg-zinc-900/40 border-r border-zinc-800/70 overflow-hidden shrink-0"
        >
          {lineNumbers.map((n) => (
            <div key={n} className="leading-6">
              {n}
            </div>
          ))}
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onScroll={handleScroll}
          placeholder="Paste or type code here, or click 'Load Sample'…"
          spellCheck={false}
          className="code-input w-full h-full p-3 font-mono text-xs text-zinc-200 resize-none bg-transparent placeholder:text-zinc-600 focus:outline-none leading-6 whitespace-pre overflow-auto"
        />

        {/* Character Counter */}
        <span
          className={`absolute bottom-2 right-3 text-[10px] font-mono pointer-events-none px-1.5 py-0.5 rounded bg-zinc-900/80 ${
            charOverLimit ? "text-red-400 border border-red-800/80" : "text-zinc-500"
          }`}
        >
          {charCount.toLocaleString()} / 15,000
        </span>
      </div>

      {/* ── Selectors Row ──────────────────────────────────── */}
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="block text-[10px] uppercase tracking-wider text-zinc-400 mb-1 font-mono">
            Language
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 text-zinc-200 rounded px-2 py-1.5 text-xs font-mono focus:outline-none focus:border-zinc-700"
          >
            {languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1">
          <label className="block text-[10px] uppercase tracking-wider text-zinc-400 mb-1 font-mono">
            Depth Level
          </label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 text-zinc-200 rounded px-2 py-1.5 text-xs font-mono focus:outline-none focus:border-zinc-700"
          >
            {levels.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Webhook URL (Collapsible) ──────────────────────── */}
      <div className="text-xs">
        <button
          type="button"
          onClick={() => setShowWebhook(!showWebhook)}
          className="text-[10px] uppercase tracking-wider text-zinc-400 hover:text-zinc-200 transition-colors flex items-center gap-1 font-mono"
        >
          <span
            className="inline-block transition-transform duration-150"
            style={{ transform: showWebhook ? "rotate(90deg)" : "rotate(0deg)" }}
          >
            ▸
          </span>
          Outbound Webhook URL (optional)
        </button>
        {showWebhook && (
          <input
            type="url"
            placeholder="https://your-server.com/webhook"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            className="mt-1 w-full bg-zinc-900 border border-zinc-800 text-zinc-200 rounded px-2.5 py-1.5 text-xs font-mono placeholder:text-zinc-600 focus:outline-none focus:border-zinc-700"
          />
        )}
      </div>

      {/* ── Error Display ──────────────────────────────────── */}
      {error && (
        <div className="text-xs text-red-400 bg-red-950/40 border border-red-900/60 rounded px-3 py-2">
          {error}
        </div>
      )}

      {/* ── Webhook Dispatch Status ────────────────────────── */}
      {webhookResult && (
        <div
          className={`text-xs rounded px-3 py-2 border font-mono ${
            webhookResult.delivered
              ? "text-emerald-400 bg-emerald-950/30 border-emerald-900/60"
              : "text-amber-400 bg-amber-950/30 border-amber-900/60"
          }`}
        >
          Webhook: {webhookResult.delivered ? "Delivered" : "Failed"}
          {webhookResult.statusCode && ` (HTTP ${webhookResult.statusCode})`}
          {webhookResult.error && ` — ${webhookResult.error}`}
        </div>
      )}

      {/* ── Explain Button ─────────────────────────────────── */}
      <button
        onClick={onExplain}
        disabled={loading || charOverLimit || code.trim().length === 0}
        className="w-full py-2.5 rounded-lg bg-zinc-100 text-zinc-950 text-sm font-semibold hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
            Analyzing Code…
          </>
        ) : (
          "Explain Code"
        )}
      </button>
    </div>
  );
}
