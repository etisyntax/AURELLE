import { NextResponse } from "next/server";

// Receives signed Paystack webhooks; logs each event once, then marks paid.
// Implemented in Phase 4/5. Returns 501 until then so nothing pretends to work.
export async function POST() {
  return NextResponse.json({ error: "not_implemented" }, { status: 501 });
}
