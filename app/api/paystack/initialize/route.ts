import { NextResponse } from "next/server";

// Starts a Paystack payment for an order or deposit; amount read from the database.
// Implemented in Phase 4/5. Returns 501 until then so nothing pretends to work.
export async function POST() {
  return NextResponse.json({ error: "not_implemented" }, { status: 501 });
}
