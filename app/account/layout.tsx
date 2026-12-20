import { requireRole } from "@/lib/auth/guards";

// Second lock behind middleware: the server re-checks the role before rendering.
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireRole(["customer", "staff", "admin"], "/account");
  return <>{children}</>;
}
