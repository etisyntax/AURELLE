import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/guards";
import { getTeam } from "@/lib/data/admin";
import { getScope } from "@/lib/data/staff";
import { publicEnv } from "@/lib/env";
import { TeamManager } from "@/components/admin/TeamManager";

export const metadata: Metadata = { title: "Team" };

export default async function Page() {
  const profile = await requireRole(["admin"], "/admin/team");
  const [{ members, invites }, scope] = await Promise.all([getTeam(), getScope(profile)]);

  return (
    <main className="mx-auto max-w-[1400px] px-5 pb-16 pt-8 md:px-8">
      <p className="text-[10px] tracking-[0.3em] text-gold">ALL KITCHENS</p>
      <h1 className="mb-10 mt-2 text-[40px] md:text-[48px]">Team</h1>
      <TeamManager members={members} invites={invites} branches={scope.branches} siteUrl={publicEnv.NEXT_PUBLIC_SITE_URL} meId={profile.id} />
    </main>
  );
}
