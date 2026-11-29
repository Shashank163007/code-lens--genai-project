"use client";

import { useState } from "react";
import type { CodeExplanation } from "@/lib/types";

type Tab = "overview" | "complexity" | "improvements" | "raw";

interface ResultTabsProps {
  result: CodeExplanation | null;
  loading: boolean;
}

export default function ResultTabs({ result, loading }: ResultTabsProps) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview & Breakdown" },
    { id: "complexity", label: "Complexity & Concepts" },
    { id: "improvements", label: "Improvements" },
    { id: "raw", label: "Raw JSON" },
  ];

  const handleCopySummary = () => {
    if (!result?.summary) return;
    navigator.clipboard.writeText(result.summary);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const handleCopyJson = () => {
    if (!result) return;
    navigator.clipboard.writeText(JSON.stringify(result, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (!result) {
    return (
      <div className="flex items-center justify-center h-full text-zinc-500">
        <div className="text-center space-y-2.5 px-8 max-w-sm">
          <div className="w-10 h-10 mx-auto rounded border border-zinc-800 bg-zinc-900/60 flex items-center justify-center font-mono text-zinc-400 text-sm">
            &lt;/&gt;
          </div>
          <p className="text-sm font-medium text-zinc-300">No explanation yet</p>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Paste code on the left (or click &quot;Load Sample&quot;), choose your depth, and click &quot;Explain Code&quot;.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      {/* ── Tab Bar ──────────────────────────────────────── */}
      <div className="flex border-b border-zinc-800 bg-zinc-950 px-2 shrink-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? "border-emerald-400 text-zinc-100 font-semibold"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab Content ──────────────────────────────────── */}
      <div className="flex-1 overflow-auto p-5">
        {activeTab === "overview" && (
          <OverviewTab
            result={result}
            onCopySummary={handleCopySummary}
            copiedSummary={copiedSummary}
          />
        )}
        {activeTab === "complexity" && <ComplexityTab result={result} />}
        {activeTab === "improvements" && <ImprovementsTab result={result} />}
        {activeTab === "raw" && (
          <RawTab
            result={result}
            onCopyJson={handleCopyJson}
            copiedJson={copiedJson}
          />
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   Loading Skeleton
   ═══════════════════════════════════════════════════════════════════════ */

function LoadingSkeleton() {
  return (
    <div className="p-5 space-y-6 animate-pulse">
      {/* Summary Skeleton */}
      <div className="bg-zinc-900/70 border border-zinc-800 rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-zinc-700" />
          <div className="h-3 w-20 bg-zinc-800 rounded" />
        </div>
        <div className="space-y-2">
          <div className="h-3.5 bg-zinc-800/80 rounded w-full" />
          <div className="h-3.5 bg-zinc-800/80 rounded w-4/5" />
        </div>
      </div>

      {/* Breakdown Header */}
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-zinc-700" />
        <div className="h-3 w-36 bg-zinc-800 rounded" />
      </div>

      {/* Line Cards Skeleton */}
      <div className="space-y-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="border border-zinc-800 rounded-lg overflow-hidden bg-zinc-900/30 space-y-2 p-3"
          >
            <div className="h-4 w-16 bg-zinc-800 rounded" />
            <div className="h-8 bg-zinc-950 rounded border border-zinc-800/60" />
            <div className="h-3 bg-zinc-800/60 rounded w-5/6" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   Overview & Breakdown Tab
   ═══════════════════════════════════════════════════════════════════════ */

function OverviewTab({
  result,
  onCopySummary,
  copiedSummary,
}: {
  result: CodeExplanation;
  onCopySummary: () => void;
  copiedSummary: boolean;
}) {
  return (
    <div className="space-y-6">
      {/* ── Summary Elevated Card ────────────────────────────── */}
      <section className="bg-zinc-900/70 border border-zinc-800 rounded-lg p-4 space-y-2 relative group">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400 font-mono">
              Summary
            </h3>
          </div>
          <button
            onClick={onCopySummary}
            className="text-[11px] font-mono text-zinc-400 hover:text-zinc-200 px-2 py-0.5 rounded border border-zinc-800 hover:bg-zinc-800/80 transition-colors"
          >
            {copiedSummary ? "Copied!" : "Copy Summary"}
          </button>
        </div>
        <p className="text-sm text-zinc-200 leading-relaxed font-normal">
          {result.summary}
        </p>
      </section>

      {/* ── Line-by-Line Breakdown ──────────────────────────── */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
          <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400 font-mono">
            Line-by-Line Breakdown
          </h3>
        </div>

        <div className="space-y-3">
          {result.lineByLine.map((item, i) => (
            <div
              key={i}
              className="border border-zinc-800 rounded-lg overflow-hidden bg-zinc-900/30"
            >
              {/* Header with clean monospace pill badge (NO uppercase, NO 'LINES' prefix) */}
              <div className="bg-zinc-900/70 px-3.5 py-2 border-b border-zinc-800/80 flex items-center justify-between">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                  {item.lines}
                </span>
              </div>

              {/* Code snippet block - only rendered if codeSnippet is present */}
              {item.codeSnippet && item.codeSnippet.trim().length > 0 && (
                <div className="p-3 bg-zinc-950/60 border-b border-zinc-800/80">
                  <pre className="font-mono text-sm bg-zinc-950 px-3 py-2 rounded border border-zinc-800 text-emerald-400 overflow-x-auto leading-relaxed whitespace-pre">
                    <code>{item.codeSnippet}</code>
                  </pre>
                </div>
              )}

              {/* Clean explanation text */}
              <div className="p-3.5 text-sm text-zinc-300 leading-relaxed">
                {item.explanation}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   Complexity & Concepts Tab
   ═══════════════════════════════════════════════════════════════════════ */

function ComplexityTab({ result }: { result: CodeExplanation }) {
  return (
    <div className="space-y-6">
      {/* Complexity */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
          <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400 font-mono">
            Complexity Analysis
          </h3>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="border border-zinc-800 bg-zinc-900/50 rounded-lg p-3">
            <div className="text-[10px] uppercase tracking-wider text-zinc-400 mb-1 font-mono">
              Time Complexity
            </div>
            <div className="text-sm font-mono font-semibold text-emerald-400">
              {result.complexity.time}
            </div>
          </div>
          <div className="border border-zinc-800 bg-zinc-900/50 rounded-lg p-3">
            <div className="text-[10px] uppercase tracking-wider text-zinc-400 mb-1 font-mono">
              Space Complexity
            </div>
            <div className="text-sm font-mono font-semibold text-emerald-400">
              {result.complexity.space}
            </div>
          </div>
        </div>
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-lg p-3.5 text-sm text-zinc-300 leading-relaxed">
          {result.complexity.explanation}
        </div>
      </section>

      {/* Key Concepts */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400 font-mono">
            Key Concepts
          </h3>
        </div>
        <div className="space-y-2">
          {result.keyConcepts.map((kc, i) => (
            <div
              key={i}
              className="border border-zinc-800 bg-zinc-900/40 rounded-lg p-3.5"
            >
              <div className="text-sm font-medium text-zinc-200 mb-1">
                {kc.concept}
              </div>
              <div className="text-xs text-zinc-400 leading-relaxed">
                {kc.description}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   Improvements Tab
   ═══════════════════════════════════════════════════════════════════════ */

function ImprovementsTab({ result }: { result: CodeExplanation }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-3">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
        <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400 font-mono">
          Suggested Improvements
        </h3>
      </div>
      {result.improvements.map((tip, i) => (
        <div
          key={i}
          className="flex gap-3 border border-zinc-800 bg-zinc-900/40 rounded-lg p-3.5"
        >
          <span className="shrink-0 w-5 h-5 rounded bg-zinc-800 flex items-center justify-center text-[10px] font-mono text-zinc-300">
            {i + 1}
          </span>
          <p className="text-sm text-zinc-300 leading-relaxed">{tip}</p>
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   Raw JSON Tab
   ═══════════════════════════════════════════════════════════════════════ */

function RawTab({
  result,
  onCopyJson,
  copiedJson,
}: {
  result: CodeExplanation;
  onCopyJson: () => void;
  copiedJson: boolean;
}) {
  const json = JSON.stringify(result, null, 2);

  return (
    <div className="relative">
      <button
        onClick={onCopyJson}
        className="absolute top-2.5 right-2.5 px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider rounded border border-zinc-700 bg-zinc-800 text-zinc-300 hover:text-white transition-colors"
      >
        {copiedJson ? "Copied!" : "Copy JSON"}
      </button>
      <pre className="text-xs bg-zinc-950 border border-zinc-800 rounded-lg p-4 overflow-auto max-h-[calc(100vh-180px)] leading-relaxed text-zinc-300 font-mono">
        <code>{json}</code>
      </pre>
    </div>
  );
}
