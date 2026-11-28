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

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview & Breakdown" },
    { id: "complexity", label: "Complexity & Concepts" },
    { id: "improvements", label: "Improvements" },
    { id: "raw", label: "Raw JSON" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <div className="text-center space-y-3">
          <div className="inline-block w-8 h-8 border-2 border-border border-t-foreground rounded-full animate-spin" />
          <p className="text-sm">Analyzing your code…</p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <div className="text-center space-y-2 px-8">
          <div className="text-4xl opacity-30 font-mono">&lt;/&gt;</div>
          <p className="text-sm">Paste code on the left and click &quot;Explain Code&quot; to get started.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* ── Tab Bar ──────────────────────────────────────── */}
      <div className="flex border-b border-zinc-800 bg-zinc-950/40 shrink-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? "border-emerald-400 text-foreground font-semibold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab Content ──────────────────────────────────── */}
      <div className="flex-1 overflow-auto p-5">
        {activeTab === "overview" && <OverviewTab result={result} />}
        {activeTab === "complexity" && <ComplexityTab result={result} />}
        {activeTab === "improvements" && <ImprovementsTab result={result} />}
        {activeTab === "raw" && <RawTab result={result} />}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   Tab Contents
   ═══════════════════════════════════════════════════════════════════════ */

function OverviewTab({ result }: { result: CodeExplanation }) {
  return (
    <div className="space-y-6">
      {/* ── Summary Card ────────────────────────────────────── */}
      <section className="bg-zinc-900/60 border border-zinc-800 rounded-lg p-4 space-y-2">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400">
            Summary
          </h3>
        </div>
        <p className="text-sm text-zinc-200 leading-relaxed font-normal">
          {result.summary}
        </p>
      </section>

      {/* ── Line-by-Line Breakdown ──────────────────────────── */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
          <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400">
            Line-by-Line Breakdown
          </h3>
        </div>
        <div className="space-y-3">
          {result.lineByLine.map((item, i) => (
            <div
              key={i}
              className="border border-zinc-800 rounded-lg overflow-hidden bg-zinc-900/30"
            >
              {/* Header with compact monospace pill badge */}
              <div className="bg-zinc-900/70 px-3.5 py-2 border-b border-zinc-800/80 flex items-center justify-between">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                  {item.lines}
                </span>
              </div>

              {/* Code snippet block - only rendered if codeSnippet is not empty */}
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

function ComplexityTab({ result }: { result: CodeExplanation }) {
  return (
    <div className="space-y-6">
      {/* Complexity */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
          <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400">
            Complexity Analysis
          </h3>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="border border-zinc-800 bg-zinc-900/50 rounded-lg p-3">
            <div className="text-[10px] uppercase tracking-wider text-zinc-400 mb-1">Time Complexity</div>
            <div className="text-sm font-mono font-semibold text-emerald-400">{result.complexity.time}</div>
          </div>
          <div className="border border-zinc-800 bg-zinc-900/50 rounded-lg p-3">
            <div className="text-[10px] uppercase tracking-wider text-zinc-400 mb-1">Space Complexity</div>
            <div className="text-sm font-mono font-semibold text-emerald-400">{result.complexity.space}</div>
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
          <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400">
            Key Concepts
          </h3>
        </div>
        <div className="space-y-2">
          {result.keyConcepts.map((kc, i) => (
            <div key={i} className="border border-zinc-800 bg-zinc-900/40 rounded-lg p-3.5">
              <div className="text-sm font-medium text-zinc-200 mb-1">{kc.concept}</div>
              <div className="text-xs text-zinc-400 leading-relaxed">{kc.description}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ImprovementsTab({ result }: { result: CodeExplanation }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-3">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
        <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400">
          Suggested Improvements
        </h3>
      </div>
      {result.improvements.map((tip, i) => (
        <div key={i} className="flex gap-3 border border-zinc-800 bg-zinc-900/40 rounded-lg p-3.5">
          <span className="shrink-0 w-5 h-5 rounded bg-zinc-800 flex items-center justify-center text-[10px] font-mono text-zinc-300">
            {i + 1}
          </span>
          <p className="text-sm text-zinc-300 leading-relaxed">{tip}</p>
        </div>
      ))}
    </div>
  );
}

function RawTab({ result }: { result: CodeExplanation }) {
  const json = JSON.stringify(result, null, 2);

  return (
    <div className="relative">
      <button
        onClick={() => navigator.clipboard.writeText(json)}
        className="absolute top-2 right-2 px-2 py-1 text-[10px] uppercase tracking-wider rounded border border-zinc-700 bg-zinc-800 text-zinc-300 hover:text-white transition-colors"
      >
        Copy
      </button>
      <pre className="text-xs bg-zinc-950 border border-zinc-800 rounded-lg p-4 overflow-auto max-h-[calc(100vh-180px)] leading-relaxed text-zinc-300">
        <code>{json}</code>
      </pre>
    </div>
  );
}
