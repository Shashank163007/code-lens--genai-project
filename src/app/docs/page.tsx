"use client";

import Link from "next/link";

function CopyButton({ text }: { text: string }) {
  return (
    <button
      onClick={() => navigator.clipboard.writeText(text)}
      className="absolute top-2 right-2 px-2 py-0.5 text-[10px] uppercase tracking-wider rounded border border-border bg-muted text-muted-foreground hover:text-foreground transition-colors"
    >
      Copy
    </button>
  );
}

function CodeBlock({ code, noCopy }: { code: string; noCopy?: boolean }) {
  return (
    <div className="relative">
      {!noCopy && <CopyButton text={code} />}
      <pre className="text-xs bg-background border border-border rounded-lg p-4 overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-lg font-semibold mt-10 mb-4 pb-2 border-b border-border">{children}</h2>;
}

function EndpointCard({
  method,
  path,
  description,
  authRequired,
  children,
}: {
  method: string;
  path: string;
  description: string;
  authRequired?: boolean;
  children?: React.ReactNode;
}) {
  const methodColor =
    method === "GET"
      ? "text-emerald-400 bg-emerald-500/10"
      : "text-blue-400 bg-blue-500/10";

  return (
    <div className="border border-border rounded-lg mb-6 overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 bg-card border-b border-border">
        <span className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded ${methodColor}`}>
          {method}
        </span>
        <code className="text-sm font-mono">{path}</code>
        {authRequired && (
          <span className="ml-auto text-[10px] uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
            Requires x-api-key
          </span>
        )}
      </div>
      <div className="px-4 py-3 space-y-3">
        <p className="text-sm text-muted-foreground">{description}</p>
        {children}
      </div>
    </div>
  );
}

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="border-b border-border bg-card px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-foreground flex items-center justify-center">
              <span className="text-background font-bold text-sm font-mono">&lt;/&gt;</span>
            </div>
            <span className="text-lg font-semibold tracking-tight">CodeLens</span>
          </Link>
          <span className="text-muted-foreground">/ API Documentation</span>
        </div>
        <Link
          href="/"
          className="px-3 py-1 text-xs font-medium rounded border border-border hover:bg-muted transition-colors"
        >
          ← Back to App
        </Link>
      </header>

      {/* ── Content ────────────────────────────────────────── */}
      <main className="max-w-3xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold mb-2">CodeLens API v1</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Programmatic access to CodeLens code explanations. All endpoints are
          served under <code className="text-xs">/api/v1</code>.
        </p>

        {/* ── Authentication ─────────────────────────────────── */}
        <SectionTitle>Authentication</SectionTitle>
        <p className="text-sm text-muted-foreground mb-3">
          All <code className="text-xs">/api/v1/*</code> endpoints require an{" "}
          <code className="text-xs">x-api-key</code> header. Valid keys are
          configured server-side via the <code className="text-xs">CLIENT_API_KEYS</code>{" "}
          environment variable (comma-separated).
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div className="border border-border rounded-lg p-3">
            <div className="text-xs font-mono text-amber-400 mb-1">401 Unauthorized</div>
            <div className="text-xs text-muted-foreground">Missing <code>x-api-key</code> header</div>
          </div>
          <div className="border border-border rounded-lg p-3">
            <div className="text-xs font-mono text-destructive mb-1">403 Forbidden</div>
            <div className="text-xs text-muted-foreground">Invalid API key</div>
          </div>
        </div>

        {/* ── Endpoints ──────────────────────────────────────── */}
        <SectionTitle>Endpoints</SectionTitle>

        {/* Health */}
        <EndpointCard
          method="GET"
          path="/api/v1/health"
          description="Health check. Returns service status and timestamp."
          authRequired
        >
          <h4 className="text-xs uppercase tracking-wider text-muted-foreground">Response (200 OK)</h4>
          <CodeBlock
            code={`{
  "status": "ok",
  "timestamp": "2025-01-01T00:00:00.000Z",
  "service": "CodeLens API"
}`}
          />
          <h4 className="text-xs uppercase tracking-wider text-muted-foreground mt-3">cURL</h4>
          <CodeBlock
            code={`curl -X GET http://localhost:3000/api/v1/health \\
  -H "x-api-key: dev-key-123"`}
          />
        </EndpointCard>

        {/* Explain */}
        <EndpointCard
          method="POST"
          path="/api/v1/explain"
          description="Explain a code snippet using the Gemini AI. Supports BYOK via the x-gemini-api-key header."
          authRequired
        >
          <h4 className="text-xs uppercase tracking-wider text-muted-foreground">Request Body</h4>
          <CodeBlock
            code={`{
  "code": "function add(a, b) { return a + b; }",
  "language": "JavaScript",
  "level": "Beginner",         // "Beginner" | "Intermediate" | "Deep Dive"
  "model": "gemini-2.0-flash", // optional, defaults to gemini-2.0-flash
  "webhookUrl": "https://..."  // optional, dispatches result to this URL
}`}
          />
          <h4 className="text-xs uppercase tracking-wider text-muted-foreground mt-3">Response (200 OK)</h4>
          <CodeBlock
            code={`{
  "summary": "A simple addition function...",
  "lineByLine": [
    {
      "lines": "1",
      "codeSnippet": "function add(a, b) { return a + b; }",
      "explanation": "Declares a function that takes two parameters..."
    }
  ],
  "complexity": {
    "time": "O(1)",
    "space": "O(1)",
    "explanation": "Constant time and space..."
  },
  "keyConcepts": [
    { "concept": "Functions", "description": "Reusable blocks of code..." }
  ],
  "improvements": [
    "Add TypeScript type annotations for parameters and return type"
  ],
  "webhook": {                 // only present if webhookUrl was provided
    "delivered": true,
    "statusCode": 200
  }
}`}
          />
          <h4 className="text-xs uppercase tracking-wider text-muted-foreground mt-3">cURL (with BYOK)</h4>
          <CodeBlock
            code={`curl -X POST http://localhost:3000/api/v1/explain \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: dev-key-123" \\
  -H "x-gemini-api-key: YOUR_GEMINI_KEY" \\
  -d '{
    "code": "print(\\"hello\\")",
    "language": "Python",
    "level": "Beginner"
  }'`}
          />
        </EndpointCard>

        {/* Webhook Test */}
        <EndpointCard
          method="POST"
          path="/api/v1/webhooks/test"
          description="Send a test webhook event to verify delivery to your endpoint."
          authRequired
        >
          <h4 className="text-xs uppercase tracking-wider text-muted-foreground">Request Body</h4>
          <CodeBlock
            code={`{
  "webhookUrl": "https://your-server.com/webhook"
}`}
          />
          <h4 className="text-xs uppercase tracking-wider text-muted-foreground mt-3">Response (200 OK)</h4>
          <CodeBlock
            code={`{
  "webhook": {
    "delivered": true,
    "statusCode": 200
  }
}`}
          />
          <h4 className="text-xs uppercase tracking-wider text-muted-foreground mt-3">cURL</h4>
          <CodeBlock
            code={`curl -X POST http://localhost:3000/api/v1/webhooks/test \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: dev-key-123" \\
  -d '{"webhookUrl": "https://your-server.com/webhook"}'`}
          />
        </EndpointCard>

        {/* Models (non-v1) */}
        <EndpointCard
          method="POST"
          path="/api/models"
          description="List available Gemini models that support content generation. No API key auth required (uses server key or optional BYOK)."
        >
          <h4 className="text-xs uppercase tracking-wider text-muted-foreground">Request Body</h4>
          <CodeBlock
            code={`{
  "apiKey": "YOUR_GEMINI_KEY"  // optional, falls back to server default
}`}
          />
          <h4 className="text-xs uppercase tracking-wider text-muted-foreground mt-3">Response (200 OK)</h4>
          <CodeBlock
            code={`{
  "models": [
    {
      "id": "gemini-2.0-flash",
      "displayName": "Gemini 2.0 Flash",
      "description": "Fast and efficient model..."
    }
  ]
}`}
          />
        </EndpointCard>

        {/* ── Webhook Payload ────────────────────────────────── */}
        <SectionTitle>Webhook Payload</SectionTitle>
        <p className="text-sm text-muted-foreground mb-3">
          When a <code className="text-xs">webhookUrl</code> is provided, CodeLens sends an HTTP POST to that URL with the following payload. The request includes an{" "}
          <code className="text-xs">x-codelens-signature</code> header containing
          an HMAC-SHA256 signature of the body using <code className="text-xs">WEBHOOK_SECRET</code>.
        </p>
        <CodeBlock
          code={`{
  "event": "code.explained",
  "timestamp": "2025-01-01T00:00:00.000Z",
  "status": "completed",
  "data": {
    "summary": "...",
    "lineByLine": [...],
    "complexity": {...},
    "keyConcepts": [...],
    "improvements": [...]
  }
}`}
        />

        {/* ── Error Codes ────────────────────────────────────── */}
        <SectionTitle>HTTP Status Codes</SectionTitle>
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-card">
                <th className="text-left px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground">Code</th>
                <th className="text-left px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground">Meaning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr><td className="px-4 py-2 font-mono text-emerald-400">200</td><td className="px-4 py-2 text-muted-foreground">Success</td></tr>
              <tr><td className="px-4 py-2 font-mono text-amber-400">400</td><td className="px-4 py-2 text-muted-foreground">Bad Request — empty code, over 15k chars, or missing fields</td></tr>
              <tr><td className="px-4 py-2 font-mono text-amber-400">401</td><td className="px-4 py-2 text-muted-foreground">Unauthorized — missing x-api-key header</td></tr>
              <tr><td className="px-4 py-2 font-mono text-destructive">403</td><td className="px-4 py-2 text-muted-foreground">Forbidden — invalid API key</td></tr>
              <tr><td className="px-4 py-2 font-mono text-destructive">500</td><td className="px-4 py-2 text-muted-foreground">Internal Server Error — Gemini failure or server misconfiguration</td></tr>
            </tbody>
          </table>
        </div>

        <div className="mt-12 mb-8 text-center text-xs text-muted-foreground">
          CodeLens API Documentation — Built with Next.js
        </div>
      </main>
    </div>
  );
}
