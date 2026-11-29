import { NextRequest, NextResponse } from "next/server";
import { listModelsUnified, InputValidationError } from "@/lib/ai-provider";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { apiKey, baseUrl } = body as { apiKey?: string; baseUrl?: string };

    const { provider, models } = await listModelsUnified(apiKey, baseUrl);
    return NextResponse.json({ provider, models });
  } catch (err) {
    if (err instanceof InputValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Failed to list models";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
