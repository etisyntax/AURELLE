import "server-only";
import { z } from "zod";

// Secrets. The "server-only" import makes the build fail if any browser
// component ever imports this file, so a secret can't leak by accident.
const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  PAYSTACK_SECRET_KEY: z.string().startsWith("sk_"),
  RESEND_API_KEY: z.string().startsWith("re_"),
  EMAIL_FROM: z.string().min(3),
});

let cached: z.infer<typeof serverSchema> | null = null;

// Read lazily so pages that don't need secrets still build without them.
export function serverEnv() {
  if (!cached) cached = serverSchema.parse(process.env);
  return cached;
}
