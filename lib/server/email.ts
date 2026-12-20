import "server-only";
import { Resend } from "resend";
import { serverEnv } from "@/lib/server/env";

// Single entry point for transactional email. Templates are added in Phase 5.
// A failed email must never undo a booking or an order, so errors are logged, not thrown.
export async function sendEmail(input: { to: string; subject: string; html: string; text: string }) {
  try {
    const resend = new Resend(serverEnv().RESEND_API_KEY);
    const { error } = await resend.emails.send({ from: serverEnv().EMAIL_FROM, ...input });
    if (error) console.error("email_failed", error);
    return !error;
  } catch (err) {
    console.error("email_failed", err);
    return false;
  }
}
