import { NextResponse } from "next/server";

// Returns open slots for a date and party size via get_available_slots.
// Implemented in Phase 4/5. Returns 501 until then so nothing pretends to work.
export async function POST() {
  return NextResponse.json({ error: "not_implemented" }, { status: 501 });
}
