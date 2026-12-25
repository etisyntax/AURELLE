// Only ever send people back to a page on this site. "//evil.com" and full URLs
// are rejected, so a crafted sign-in link can't bounce someone to a fake page.
export function safeNext(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if (value.startsWith("/sign-in") || value.startsWith("/register") || value.startsWith("/auth/")) return null;
  return value.slice(0, 200);
}
