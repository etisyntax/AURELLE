"use client";

import { Suspense, useCallback, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { submitEnquiry } from "@/app/actions/enquiries";
import { usePrefill } from "@/lib/usePrefill";

const tag = "text-[10px] tracking-[0.3em] text-gold";
const field = "mt-1.5 w-full border-b border-ivory/25 bg-transparent py-3 text-base text-ivory placeholder:text-ivory/40 focus:border-gold focus:outline-none aria-[invalid=true]:border-gold";
const select = `${field} select-chev appearance-none [&>option]:bg-midnight`;

export const TOPICS = [
  { id: "general", label: "A general question" },
  { id: "private-dining", label: "Private dining" },
  { id: "corporate", label: "Corporate dining or an event" },
  { id: "celebration", label: "A birthday or anniversary" },
  { id: "feedback", label: "Feedback on a visit" },
  { id: "press", label: "Press" },
  { id: "careers", label: "Working at AURÉLLE" },
] as const;

type Topic = (typeof TOPICS)[number]["id"];
// Topics where a date and group size help the team reply properly.
const EVENT_TOPICS: Topic[] = ["private-dining", "corporate", "celebration"];

type Props = { branches: { slug: string; city: string }[]; topic?: Topic; defaultTopic?: Topic; experience?: string; heading?: boolean };

function Form({ branches, topic: fixedTopic, defaultTopic = "general", experience = "", heading = true }: Props) {
  const sp = useSearchParams();
  const fromUrl = TOPICS.find((t) => t.id === sp.get("topic"))?.id;
  const [form, setForm] = useState({
    topic: (fixedTopic ?? fromUrl ?? defaultTopic) as Topic,
    branch: branches.some((b) => b.slug === sp.get("branch")) ? sp.get("branch")! : "",
    name: "", email: "", phone: "", date: "", guests: "", message: "", website: "",
  });
  const prefill = useCallback((fn: (f: typeof form) => typeof form) => setForm(fn), []);
  usePrefill(prefill);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [err, setErr] = useState<{ text: string; field?: string } | null>(null);
  const lock = useRef(false);
  const isEvent = EVENT_TOPICS.includes(form.topic);
  const today = new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lock.current) return;              // a double tap sends one message
    lock.current = true;
    setErr(null);
    setState("sending");
    const res = await submitEnquiry({ ...form, experience, date: isEvent ? form.date : "", guests: isEvent ? form.guests : "" });
    if (res.ok) setState("sent");
    else { setErr({ text: res.error, field: res.field }); setState("idle"); lock.current = false; }
  };

  if (state === "sent") {
    const city = branches.find((b) => b.slug === form.branch)?.city;
    return (
      <div role="status" className="border border-ivory/15 p-8">
        <p className={tag}>MESSAGE SENT</p>
        <p className="mt-4 font-display text-[32px] leading-tight">Thank you, {form.name.split(" ")[0]}.</p>
        <p className="mt-3 text-ivory/70">{city ? `The ${city} team` : "Our team"} will reply to {form.email} within a day, usually sooner.{isEvent ? " For events we'll send a menu and a quote." : ""}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-7 sm:grid-cols-2 sm:gap-x-6">
      {heading && <h2 className="font-display text-[34px] leading-none sm:col-span-2">Send us a message</h2>}
      {/* Hidden from people; bots that fill it are ignored. */}
      <label className="absolute -left-[9999px]" aria-hidden>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} /></label>

      {!fixedTopic && (
        <label className="block sm:col-span-2"><span className={tag}>ABOUT</span>
          <select value={form.topic} onChange={set("topic")} className={select} aria-invalid={err?.field === "topic"}>
            {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
      )}
      <label className="block sm:col-span-2"><span className={tag}>KITCHEN</span>
        <select value={form.branch} onChange={set("branch")} className={select}>
          <option value="">Any or not sure</option>
          {branches.map((b) => <option key={b.slug} value={b.slug}>{b.city}</option>)}
        </select>
      </label>
      <label className="block sm:col-span-2"><span className={tag}>FULL NAME</span>
        <input value={form.name} onChange={set("name")} autoComplete="name" required aria-invalid={err?.field === "name"} className={field} placeholder="Adaeze Okafor" />
      </label>
      <label className="block"><span className={tag}>EMAIL</span>
        <input value={form.email} onChange={set("email")} type="email" inputMode="email" autoComplete="email" spellCheck={false} required aria-invalid={err?.field === "email"} className={field} placeholder="you@example.com" />
      </label>
      <label className="block"><span className={tag}>PHONE <span className="text-ivory/40">(OPTIONAL)</span></span>
        <input value={form.phone} onChange={set("phone")} type="tel" inputMode="tel" autoComplete="tel" aria-invalid={err?.field === "phone"} className={field} placeholder="0803 000 0000" />
      </label>
      {isEvent && (
        <>
          <label className="block"><span className={tag}>DATE <span className="text-ivory/40">(IF YOU KNOW)</span></span>
            <input value={form.date} onChange={set("date")} type="date" min={today} className={`${field} [color-scheme:dark]`} />
          </label>
          <label className="block"><span className={tag}>GUESTS</span>
            <input value={form.guests} onChange={set("guests")} inputMode="numeric" className={field} placeholder="12" aria-invalid={err?.field === "guests"} />
          </label>
        </>
      )}
      <label className="block sm:col-span-2"><span className={tag}>MESSAGE</span>
        <textarea value={form.message} onChange={set("message")} rows={4} maxLength={4000} required aria-invalid={err?.field === "message"}
          className={`${field} resize-none`} placeholder={isEvent ? "The occasion, the time, any menu or dietary needs." : "How can we help?"} />
      </label>
      {err && <p role="alert" className="text-sm text-gold sm:col-span-2">{err.text}</p>}
      <button type="submit" disabled={state === "sending"} className="btn-gold sm:col-span-2 disabled:opacity-60">
        {state === "sending" ? "Sending…" : "Send message"}
      </button>
      <p className="-mt-3 text-xs text-ivory/45 sm:col-span-2">We use your details only to reply. See our <a href="/privacy" className="lnk hit">privacy notice</a>.</p>
    </form>
  );
}

// A new ?topic= (for example from an "Enquire" link on the same page) starts the form afresh with that topic.
function Keyed(props: Props) {
  const sp = useSearchParams();
  return <Form key={sp.get("topic") ?? ""} {...props} />;
}

// Reads ?topic= and ?branch= in the browser, so the page itself stays cached.
export function EnquiryForm(props: Props) {
  return (
    <Suspense fallback={null}>
      <Keyed {...props} />
    </Suspense>
  );
}
