import { NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/lib/auth";
import { explainCode, InputValidationError } from "@/lib/gemini";
import { dispatchWebhook } from "@/lib/webhook";
import type { ExplainRequest, WebhookResult } from "@/lib/types";

export async function POST(request: NextRequest) {
  // Auth check
  const authError = validateApiKey(request);
  if (authError) return authError;

  try {
    const body = (await request.json()) as Partial<ExplainRequest> & {
      webhookUrl?: string;
    };

    // Allow BYOK via header
    const headerApiKey = request.headers.get("x-gemini-api-key");

    const explainRequest: ExplainRequest = {
      code: body.code ?? "",
      language: body.language ?? "Auto-detect",
      level: body.level ?? "Intermediate",
      model: body.model,
      apiKey: headerApiKey ?? body.apiKey,
    };

    const explanation = await explainCode(explainRequest);

    // Webhook dispatch (non-blocking, never crashes main request)
    let webhook: WebhookResult | undefined;
    if (body.webhookUrl) {
      webhook = await dispatchWebhook(body.webhookUrl, {
        event: "code.explained",
        timestamp: new Date().toISOString(),
        status: "completed",
        data: explanation,
      });
    }

    return NextResponse.json({
      ...explanation,
      ...(webhook ? { webhook } : {}),
    });
  } catch (err) {
    if (err instanceof InputValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
