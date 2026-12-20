import { NextResponse } from "next/server";

// Saves a contact or experience enquiry and notifies the restaurant.
// Implemented in Phase 4/5. Returns 501 until then so nothing pretends to work.
export async function POST() {
  return NextResponse.json({ error: "not_implemented" }, { status: 501 });
}
