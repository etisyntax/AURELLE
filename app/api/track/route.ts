import { NextResponse } from "next/server";

// Looks up an order or reservation by private token (service role, hashed compare).
// Implemented in Phase 4/5. Returns 501 until then so nothing pretends to work.
export async function POST() {
  return NextResponse.json({ error: "not_implemented" }, { status: 501 });
}
