import { NextResponse } from "next/server";

// Creates a booking request through create_reservation (capacity locked, idempotent).
// Implemented in Phase 4/5. Returns 501 until then so nothing pretends to work.
export async function POST() {
  return NextResponse.json({ error: "not_implemented" }, { status: 501 });
}
