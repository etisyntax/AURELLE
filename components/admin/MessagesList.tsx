"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { clsx } from "clsx";
import { Phone, Mail, MessageCircle } from "lucide-react";
import type { Message } from "@/lib/data/admin";
import { setMessageHandled } from "@/app/actions/admin";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const when = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 3600e3);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${d.toISOString().slice(11, 16)}`;
};

export function MessagesList({ messages, show }: { messages: Message[]; show: "open" | "all" }) {
  return (
    <div>
      <div role="group" aria-label="Show" className="mb-6 inline-flex border border-ivory/15 text-xs">
        {([["open", "To reply"], ["all", "All"]] as const).map(([v, label]) => (
          <Link key={v} href={v === "open" ? "/admin/messages" : "/admin/messages?show=all"} aria-current={show === v ? "true" : undefined}
            className={clsx("press px-3 py-2", show === v ? "bg-ivory text-midnight" : "text-ivory/65 hover:text-ivory")}>{label}</Link>
        ))}
      </div>
      {messages.length === 0 ? (
        <p className="border border-dashed border-ivory/10 px-4 py-14 text-center text-sm text-ivory/45">{show === "open" ? "Nothing waiting for a reply." : "No messages yet."}</p>
      ) : (
        <ul className="grid gap-4">{messages.map((m) => <MessageCard key={m.id} m={m} />)}</ul>
      )}
    </div>
  );
}

function MessageCard({ m }: { m: Message }) {
  const [busy, start] = useTransition();
  const [handled, setHandled] = useState(m.is_read);
  const [err, setErr] = useState<string | null>(null);
  const flip = () => {
    if (busy) return;
    const next = !handled;
    setHandled(next);
    setErr(null);
    start(async () => {
      const res = await setMessageHandled(m.id, next);
      if (!res.ok) { setHandled(!next); setErr(res.error); }
    });
  };
  const digits = m.phone?.replace(/\D/g, "") ?? "";
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? "234" + digits.slice(1) : digits}` : null;
  const replySubject = encodeURIComponent(`Re: ${m.subject} at AURÉLLE`);

  return (
    <li className={clsx("border p-6", handled ? "border-ivory/10 opacity-70" : "border-ivory/20")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.3em] text-gold">{m.subject.toUpperCase()}{m.branch ? ` · ${m.branch.city.toUpperCase()}` : ""}</p>
          <p className="mt-2 text-lg">{m.name}</p>
          <p className="text-xs text-ivory/50">{when(m.created_at)}{m.guests ? ` · ${m.guests} guests` : ""}{m.preferred_date ? ` · for ${m.preferred_date}` : ""}</p>
        </div>
        <button type="button" role="switch" aria-checked={handled} onClick={flip} disabled={busy}
          className={clsx("press min-h-10 border px-3 text-xs", handled ? "border-ivory/20 text-ivory/70" : "border-gold text-gold")}>
          {handled ? `Handled${m.handler?.full_name ? ` by ${m.handler.full_name.split(" ")[0]}` : ""}` : "Mark as handled"}
        </button>
      </div>
      <p className="mt-4 whitespace-pre-line text-ivory/85">{m.message}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <a href={`mailto:${m.email}?subject=${replySubject}`} className="press inline-flex min-h-10 items-center gap-2 border border-ivory/15 px-3 text-xs text-ivory/80 hover:border-gold hover:text-gold"><Mail size={14} aria-hidden /> {m.email}</a>
        {m.phone && <a href={`tel:${m.phone.replace(/\s/g, "")}`} className="press inline-flex min-h-10 items-center gap-2 border border-ivory/15 px-3 text-xs text-ivory/80 hover:border-gold hover:text-gold"><Phone size={14} aria-hidden /> {m.phone}</a>}
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="press inline-flex min-h-10 items-center gap-2 border border-ivory/15 px-3 text-xs text-ivory/80 hover:border-gold hover:text-gold"><MessageCircle size={14} aria-hidden /> WhatsApp</a>}
      </div>
      {err && <p role="alert" className="mt-3 text-sm text-gold">{err}</p>}
    </li>
  );
}
