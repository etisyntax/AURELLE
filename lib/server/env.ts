import "server-only";

// Secrets. The "server-only" import makes the build fail if any browser
// component ever imports this file, so a secret can't leak by accident.
//
// Each secret is read only when the feature that needs it runs. The site can
// deploy before Paystack or Resend are set up, and a missing key fails loudly
// at the exact feature that needs it instead of taking the whole site down.
const RULES = {
  SUPABASE_SECRET_KEY: (v: string) => v.length >= 20,   // sb_secret_... (replaces the service role key)
  PAYSTACK_SECRET_KEY: (v: string) => v.startsWith("sk_"),
  RESEND_API_KEY: (v: string) => v.startsWith("re_"),
  EMAIL_FROM: (v: string) => v.length >= 3,
} as const;

export type SecretName = keyof typeof RULES;

export function secret(name: SecretName): string {
  const value = process.env[name];
  if (!value || !RULES[name](value)) {
    throw new Error(`missing_or_invalid_env: ${name}`);
  }
  return value;
}
