import "server-only";
import crypto from "node:crypto";
import { serverEnv } from "@/lib/server/env";

const BASE = "https://api.paystack.co";

type PaystackResponse<T> = { status: boolean; message: string; data: T };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${serverEnv().PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  const body = (await res.json()) as PaystackResponse<T>;
  if (!res.ok || !body.status) throw new Error(`paystack_error: ${body.message}`);
  return body.data;
}

// Starts a payment. Amount comes from our database, never from the browser.
export function initializeTransaction(input: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
}) {
  return call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      reference: input.reference,
      callback_url: input.callbackUrl,
      currency: "NGN",
      metadata: input.metadata,
    }),
  });
}

// Asks Paystack directly whether a reference was paid, and for how much.
export function verifyTransaction(reference: string) {
  return call<{ status: string; amount: number; currency: string; reference: string; paid_at: string | null }>(
    `/transaction/verify/${encodeURIComponent(reference)}`,
  );
}

// Webhooks are signed with HMAC SHA512 of the raw body using our secret key.
export function isValidWebhookSignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  const expected = crypto.createHmac("sha512", serverEnv().PAYSTACK_SECRET_KEY).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function newReference(prefix: "ORD" | "DEP") {
  return `AUR-${prefix}-${crypto.randomUUID()}`;
}
