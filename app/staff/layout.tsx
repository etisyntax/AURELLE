import { requireRole } from "@/lib/auth/guards";

// Second lock behind middleware: the server re-checks the role before rendering.
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireRole(["staff", "admin"], "/staff");
  return <>{children}</>;
}
