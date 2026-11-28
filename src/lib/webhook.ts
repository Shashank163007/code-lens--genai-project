import { createHmac } from "crypto";
import type { WebhookPayload, WebhookResult } from "./types";

/**
 * Signs a payload string with HMAC-SHA256 using the WEBHOOK_SECRET.
 */
function signPayload(payload: string): string {
  const secret = process.env.WEBHOOK_SECRET ?? "default-secret";
  return createHmac("sha256", secret).update(payload).digest("hex");
}

/**
 * Dispatches a webhook POST to the given URL with a signed payload.
 * Never throws — returns a WebhookResult indicating success/failure.
 */
export async function dispatchWebhook(
  webhookUrl: string,
  payload: WebhookPayload
): Promise<WebhookResult> {
  try {
    const body = JSON.stringify(payload);
    const signature = signPayload(body);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-codelens-signature": signature,
      },
      body,
      signal: controller.signal,
    });

    clearTimeout(timeout);

    return {
      delivered: response.ok,
      statusCode: response.status,
    };
  } catch (err) {
    return {
      delivered: false,
      error: err instanceof Error ? err.message : "Unknown webhook error",
    };
  }
}
