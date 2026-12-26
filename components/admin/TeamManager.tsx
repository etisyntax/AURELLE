"use client";

import { useState, useTransition } from "react";
import { clsx } from "clsx";
import type { Invite, Member } from "@/lib/data/admin";
import { inviteStaff, revokeInvite, updateMember, type AdminResult } from "@/app/actions/admin";

type Branch = { slug: string; city: string };
const tag = "text-[10px] tracking-[0.3em] text-gold";
const field = "mt-1.5 w-full border-b border-ivory/25 bg-transparent py-3 text-base focus:border-gold focus:outline-none";
const select = "mt-1.5 w-full select-chev appearance-none border-b border-ivory/25 bg-transparent py-3 text-base focus:border-gold focus:outline-none [&>option]:bg-midnight";

export function TeamManager({ members, invites, branches, siteUrl, meId }: { members: Member[]; invites: Invite[]; branches: Branch[]; siteUrl: string; meId: string }) {
  const [busy, start] = useTransition();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"staff" | "admin">("staff");
  const [branch, setBranch] = useState(branches[0]?.slug ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const run = (fn: () => Promise<AdminResult>, okText?: string | ((res: { joined?: boolean }) => string)) => {
    if (busy) return;
    setMsg(null);
    start(async () => {
      const res = await fn();
      const text = res.ok && typeof okText === "function" ? okText(res) : okText;
      setMsg(res.ok ? (text ? { ok: true, text: text as string } : null) : { ok: false, text: res.error });
    });
  };

  const invite = (e: React.FormEvent) => {
    e.preventDefault();
    const to = email.trim();
    run(async () => {
      const res = await inviteStaff({ email: to, role, branch: role === "admin" ? "" : branch });
      if (res.ok) setEmail("");
      return res;
    }, (res) => res.joined
      ? `${to} already has an account, so they're on the team now. Ask them to refresh or sign in.`
      : `Invite saved for ${to}. Send them the sign-up link below.`);
  };

  const signUpLink = `${siteUrl}/register?next=%2Fstaff`;
  const copy = async (id: string) => {
    try { await navigator.clipboard.writeText(signUpLink); setCopied(id); setTimeout(() => setCopied(null), 2000); } catch { /* clipboard blocked */ }
  };

  return (
    <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <section aria-labelledby="invite">
        <h2 id="invite" className="font-sans text-sm text-ivory">Invite someone</h2>
        <p className="mt-2 text-sm text-ivory/60">They register with this email and get access as soon as they confirm it. If they already have an account, it applies straight away.</p>
        <form onSubmit={invite} className="mt-6 grid gap-6" noValidate>
          <label className="block">
            <span className={tag}>EMAIL</span>
            <input type="email" inputMode="email" autoComplete="off" spellCheck={false} required value={email}
              onChange={(e) => setEmail(e.target.value)} className={field} placeholder="chef.kemi@example.com" />
          </label>
          <div className="grid grid-cols-2 gap-5">
            <label className="block">
              <span className={tag}>ROLE</span>
              <select value={role} onChange={(e) => setRole(e.target.value as "staff" | "admin")} className={select}>
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <label className={clsx("block", role === "admin" && "opacity-40")}>
              <span className={tag}>KITCHEN</span>
              <select value={role === "admin" ? "" : branch} disabled={role === "admin"} onChange={(e) => setBranch(e.target.value)} className={select}>
                {role === "admin" && <option value="">All kitchens</option>}
                {branches.map((b) => <option key={b.slug} value={b.slug}>{b.city}</option>)}
              </select>
            </label>
          </div>
          <p className="text-xs text-ivory/45">{role === "admin" ? "Admins see takings, the team and menu prices for all three kitchens." : "Staff run bookings, orders and sold-out dishes for their kitchen only."}</p>
          {msg && <p role={msg.ok ? "status" : "alert"} className={clsx("text-sm", msg.ok ? "text-ivory/80" : "text-gold")}>{msg.text}</p>}
          <button type="submit" disabled={busy || !email.trim()} className="btn-gold w-full disabled:opacity-50">Send invite</button>
        </form>

        {invites.length > 0 && (
          <div className="mt-12">
            <h3 className="border-b border-ivory/10 pb-3 font-sans text-sm text-ivory/70">Waiting to join ({invites.length})</h3>
            <ul>
              {invites.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-ivory/[0.06] py-4">
                  <div className="min-w-0">
                    <p className="truncate">{i.email}</p>
                    <p className="text-xs text-ivory/50">
                      {i.role === "admin" ? "Admin" : `Staff, ${i.branch?.city ?? "all kitchens"}`} · expires {new Date(i.expires_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => copy(i.id)} className="press min-h-10 border border-ivory/15 px-3 text-xs text-ivory/80 hover:border-gold hover:text-gold">
                      {copied === i.id ? "Copied" : "Copy sign-up link"}
                    </button>
                    <button type="button" disabled={busy} onClick={() => run(() => revokeInvite(i.id))} className="press min-h-10 px-2 text-xs text-ivory/50 hover:text-ivory">Cancel</button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="team">
        <h2 id="team" className="border-b border-ivory/10 pb-3 font-sans text-sm text-ivory">Team ({members.length})</h2>
        <ul>
          {members.map((m) => <MemberRow key={m.id} m={m} branches={branches} isMe={m.id === meId} />)}
        </ul>
      </section>
    </div>
  );
}

function MemberRow({ m, branches, isMe }: { m: Member; branches: Branch[]; isMe: boolean }) {
  const [busy, start] = useTransition();
  const [role, setRole] = useState<"staff" | "admin">(m.role);
  const [branch, setBranch] = useState(m.branch?.slug ?? "");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const changed = role !== m.role || (role === "staff" && branch !== (m.branch?.slug ?? ""));

  const save = (nextRole: string, nextBranch: string) => {
    if (busy) return;
    setMsg(null);
    start(async () => {
      const res = await updateMember({ id: m.id, role: nextRole, branch: nextRole === "staff" ? nextBranch : "" });
      if (!res.ok) setMsg(res.error);
    });
  };

  return (
    <li className="border-b border-ivory/[0.06] py-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-[180px] flex-1">
          <p>{m.full_name ?? m.email.split("@")[0]}{isMe && <span className="ml-2 text-xs text-gold">You</span>}</p>
          <p className="truncate text-xs text-ivory/50">{m.email}</p>
        </div>
        {isMe ? (
          <p className="text-sm text-ivory/60">Admin · all kitchens</p>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <select aria-label={`Role for ${m.email}`} value={role} onChange={(e) => setRole(e.target.value as "staff" | "admin")}
              className="select-chev min-h-10 appearance-none border border-ivory/15 bg-transparent px-3 text-sm [&>option]:bg-midnight">
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
            {role === "staff" && (
              <select aria-label={`Kitchen for ${m.email}`} value={branch} onChange={(e) => setBranch(e.target.value)}
                className="select-chev min-h-10 appearance-none border border-ivory/15 bg-transparent px-3 text-sm [&>option]:bg-midnight">
                <option value="">All kitchens</option>
                {branches.map((b) => <option key={b.slug} value={b.slug}>{b.city}</option>)}
              </select>
            )}
            {changed && <button type="button" disabled={busy} onClick={() => save(role, branch)} className="btn-gold min-h-10 px-4 disabled:opacity-60">Save</button>}
            {!confirmRemove ? (
              <button type="button" onClick={() => setConfirmRemove(true)} className="press min-h-10 px-2 text-xs text-ivory/50 hover:text-ivory">Remove</button>
            ) : (
              <span className="flex items-center gap-2 text-xs">
                <span className="text-ivory/70">Remove access?</span>
                <button type="button" disabled={busy} onClick={() => save("customer", "")} className="btn-line min-h-10 px-3 text-gold">Remove</button>
                <button type="button" onClick={() => setConfirmRemove(false)} className="press min-h-10 px-2 text-ivory/60">Keep</button>
              </span>
            )}
          </div>
        )}
      </div>
      {msg && <p role="alert" className="mt-2 text-sm text-gold">{msg}</p>}
    </li>
  );
}
