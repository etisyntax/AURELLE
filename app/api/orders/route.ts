import { NextResponse } from "next/server";

// Creates an order through the create_order database function (server-priced, idempotent).
// Implemented in Phase 4/5. Returns 501 until then so nothing pretends to work.
export async function POST() {
  return NextResponse.json({ error: "not_implemented" }, { status: 501 });
}
