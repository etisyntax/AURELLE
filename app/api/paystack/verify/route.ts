import { NextResponse } from "next/server";

// Verifies a returning payment with Paystack before showing any success state.
// Implemented in Phase 4/5. Returns 501 until then so nothing pretends to work.
export async function POST() {
  return NextResponse.json({ error: "not_implemented" }, { status: 501 });
}
