import { NextRequest, NextResponse } from "next/server";
import { listModels, InputValidationError } from "@/lib/gemini";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const apiKey = (body as { apiKey?: string }).apiKey;

    const models = await listModels(apiKey);
    return NextResponse.json({ models });
  } catch (err) {
    if (err instanceof InputValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Failed to list models";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
