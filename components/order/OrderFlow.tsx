"use client";

import { usePrefill } from "@/lib/usePrefill";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import { useCart } from "@/components/cart/CartProvider";
import { placeOrder } from "@/app/actions/orders";
import { formatNaira } from "@/lib/money";
import { lagosNow, type HoursRow } from "@/lib/hours";
import type { Branch, DeliveryZone, MenuCategory, MenuItem } from "@/lib/data/public";
import { useSoldOut } from "./useSoldOut";

type Props = {
  branches: Branch[]; zones: DeliveryZone[]; hours: HoursRow[];
  categories: MenuCategory[]; items: MenuItem[]; orderCutoff: number;
  initialBranch?: string;
};

const tag = "text-[10px] tracking-[0.3em] text-gold";
const fieldBox = "mt-1.5 w-full border-b border-ivory/25 bg-transparent py-3 text-base text-ivory placeholder:text-ivory/40 focus:border-gold focus:outline-none";
const KEY = "aurelle.order.prefs.v1";

/** Whether the kitchen takes online orders right now (last order 45 minutes before closing). */
function kitchenState(hours: HoursRow[], cutoff: number) {
  const l = lagosNow();
  const now = l.getUTCHours() * 60 + l.getUTCMinutes();
  const r = hours.find((h) => h.weekday === l.getUTCDay());
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  if (!r || r.is_closed || !r.opens_at || !r.closes_at) return { open: false, line: "We’re closed today. Online ordering opens on our next service day." };
  const o = toMin(r.opens_at), last = toMin(r.closes_at) - cutoff;
  if (now < o) return { open: false, line: `Online ordering opens today at ${fmt(o)}. You can fill your basket now.` };
  if (now > last) return { open: false, line: "The kitchen has closed for online orders today. You can fill your basket for tomorrow." };
  return { open: true, line: `Kitchen open for orders until ${fmt(last)}.` };
}

export function OrderFlow({ branches, zones, hours, categories, items: menuItems, orderCutoff, initialBranch }: Props) {
  const cart = useCart();
  const [fulfilment, setFulfilment] = useState<"delivery" | "pickup">("delivery");
  const [branch, setBranch] = useState(branches.some((b) => b.slug === initialBranch) ? initialBranch! : branches[0]?.slug ?? "");
  const [zoneId, setZoneId] = useState<string>("");
  const [kitchen, setKitchen] = useState<{ open: boolean; line: string } | null>(null);
  const [step, setStep] = useState<"menu" | "checkout">("menu");
  const [cat, setCat] = useState(categories[0]?.slug ?? "");

  // A dish this kitchen has sold out today shows as unavailable, like one taken off the menu.
  const soldOut = useSoldOut(branch);
  const items = useMemo(
    () => (soldOut.size ? menuItems.map((i) => (soldOut.has(i.id) ? { ...i, is_available: false } : i)) : menuItems),
    [menuItems, soldOut],
  );

  // Remember the last choice of branch and delivery or pickup on this device.
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      if (!initialBranch && branches.some((b) => b.slug === p.branch)) setBranch(p.branch);
      if (p.fulfilment === "pickup" || p.fulfilment === "delivery") setFulfilment(p.fulfilment);
    } catch { /* ignore */ }
  }, [branches, initialBranch]);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ branch, fulfilment })); } catch { /* ignore */ }
  }, [branch, fulfilment]);

  useEffect(() => {
    const tick = () => setKitchen(kitchenState(hours, orderCutoff));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [hours, orderCutoff]);

  const b = branches.find((x) => x.slug === branch) ?? branches[0];
  const branchZones = zones.filter((z) => z.branch === branch);
  const zone = branchZones.find((z) => z.id === zoneId);
  useEffect(() => { if (!branchZones.some((z) => z.id === zoneId)) setZoneId(""); }, [branch]); // eslint-disable-line react-hooks/exhaustive-deps

  // Basket lines priced from the live menu, never from what was saved on the device.
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const lines = cart.lines
    .map((l) => ({ ...l, item: byId.get(l.id) }))
    .filter((l): l is typeof l & { item: MenuItem } => !!l.item);
  const unavailable = lines.filter((l) => !l.item.is_available);
  const subtotal = lines.reduce((a, l) => a + l.item.price_kobo * l.qty, 0);
  const fee = fulfilment === "delivery" ? zone?.fee_kobo ?? 0 : 0;
  const count = lines.reduce((a, l) => a + l.qty, 0);

  const groups = categories
    .map((c) => ({ ...c, items: items.filter((i) => i.category_id === c.id).sort((a, z) => a.sort_order - z.sort_order) }))
    .filter((g) => g.items.length);

  const howBar = (
    <div className="grid gap-6 border-y border-ivory/12 py-6 md:grid-cols-[auto_1fr_1fr] md:items-end md:gap-8">
      <fieldset>
        <legend className={tag}>HOW</legend>
        <div className="mt-3 grid grid-cols-2 border border-ivory/20">
          {(["delivery", "pickup"] as const).map((f, i) => (
            <button key={f} type="button" aria-pressed={fulfilment === f} onClick={() => setFulfilment(f)}
              className={clsx("press min-h-12 px-6 text-sm capitalize", i > 0 && "border-l border-ivory/20",
                fulfilment === f ? "bg-ivory text-midnight" : "hover:text-gold")}>
              {f}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className={tag}>{fulfilment === "delivery" ? "KITCHEN" : "PICK UP FROM"}</span>
        <select value={branch} onChange={(e) => setBranch(e.target.value)}
          className="mt-3 h-12 w-full border border-ivory/20 bg-midnight px-4 text-base focus:border-gold focus:outline-none [color-scheme:dark]">
          {branches.map((x) => <option key={x.slug} value={x.slug}>{x.city}</option>)}
        </select>
      </label>
      {fulfilment === "delivery" ? (
        <label className="block">
          <span className={tag}>YOUR AREA</span>
          <select id="f-zoneId" value={zoneId} onChange={(e) => setZoneId(e.target.value)}
            className="mt-3 h-12 w-full border border-ivory/20 bg-midnight px-4 text-base focus:border-gold focus:outline-none [color-scheme:dark]">
            <option value="">Choose your area</option>
            {branchZones.map((z) => <option key={z.id} value={z.id}>{z.name} · {formatNaira(z.fee_kobo)} · about {z.eta_minutes} min</option>)}
          </select>
        </label>
      ) : (
        <div className="text-sm text-taupe md:pb-3">{b?.street}, {b?.area}</div>
      )}
    </div>
  );

  // ---- checkout ----
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", addressNotes: "", notes: "" });
  usePrefill(setForm);  // signed-in guests don't retype their details
  const [err, setErr] = useState<{ field?: string; message: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ orderNo: string; totalKobo: number; token: string | null; fulfilment: string; eta?: number; city: string } | null>(null);
  const keyRef = useRef("");
  const lock = useRef(false);
  const basketSig = lines.map((l) => `${l.id}x${l.qty}`).join(",");
  useEffect(() => { keyRef.current = crypto.randomUUID(); }, [basketSig, branch, fulfilment, zoneId]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true; setSending(true); setErr(null);
    const res = await placeOrder({
      branch, fulfilment, zoneId: zoneId || null,
      items: lines.filter((l) => l.item.is_available).map((l) => ({ id: l.id, qty: l.qty })),
      name: form.name, phone: form.phone, email: form.email,
      address: form.address || undefined, addressNotes: form.addressNotes || undefined, notes: form.notes || undefined,
      key: keyRef.current,
    });
    if (res.ok) {
      setDone({ orderNo: res.orderNo, totalKobo: res.totalKobo, token: res.token, fulfilment, eta: zone?.eta_minutes, city: b?.city ?? "" });
      cart.clear();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setErr({ field: res.field, message: res.message });
      if (res.field) document.getElementById(`f-${res.field}`)?.focus();
    }
    lock.current = false; setSending(false);
  }

  if (done) {
    return (
      <div className="mx-auto max-w-[640px] text-center">
        <p className={tag}>ORDER RECEIVED</p>
        <h2 className="mt-4 font-display text-[44px] font-light leading-none md:text-[64px]">Thank you, {form.name.split(" ")[0]}.</h2>
        <p className="mt-5 text-taupe">
          The {done.city} kitchen has your order. {done.fulfilment === "delivery" ? `Delivery usually takes about ${done.eta ?? 45} minutes once confirmed.` : "We’ll have it ready for you at the pass."}
        </p>
        <div className="mt-10 border border-ivory/15 bg-[#17120f] p-6 text-left md:p-8">
          <div className="flex items-baseline justify-between gap-4 border-b border-ivory/12 pb-5">
            <span className={tag}>ORDER</span>
            <span className="font-display text-[28px] tabular-nums">{done.orderNo}</span>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-y-4 text-sm">
            <dt className="text-taupe">Total</dt><dd className="text-right font-medium tabular-nums">{formatNaira(done.totalKobo)}</dd>
            <dt className="text-taupe">Payment</dt><dd className="text-right">{done.fulfilment === "delivery" ? "On delivery, cash or transfer" : "At pickup, cash, card or transfer"}</dd>
            <dt className="text-taupe">Status</dt><dd className="text-right text-gold">Waiting for the kitchen</dd>
          </dl>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
          {done.token && <Link href={`/track/order/${done.token}`} className="btn-gold min-h-14">Track this order</Link>}
          <Link href="/menu" className="lnk eyebrow">Back to the menu</Link>
        </div>
        {done.token && <p className="mt-6 text-[13px] text-taupe">Save the tracking link: it is the only way to follow this order without an account.</p>}
      </div>
    );
  }

  const summary = (
    <aside className="min-w-0 md:sticky md:top-8 md:col-span-5 md:col-start-8 md:self-start lg:col-span-4 lg:col-start-9">
      <div className="border border-ivory/12 bg-[#17120f] p-6">
        <div className="flex items-baseline justify-between">
          <p className={tag}>YOUR ORDER</p>
          {lines.length > 0 && step === "menu" && <button type="button" onClick={() => cart.clear()} className="lnk text-xs text-taupe">Clear</button>}
        </div>
        {lines.length === 0 ? (
          <p className="mt-6 text-sm text-taupe">Your basket is empty. Add dishes from the menu.</p>
        ) : (
          <ul className="mt-4 divide-y divide-ivory/10">
            {lines.map((l) => (
              <li key={l.id} className={clsx("flex items-center gap-3 py-3", !l.item.is_available && "opacity-50")}>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px]">{l.item.name}</p>
                  <p className="text-xs text-taupe tabular-nums">{l.item.is_available ? formatNaira(l.item.price_kobo * l.qty) : "Sold out today"}</p>
                </div>
                {step === "menu" ? (
                  <Stepper qty={l.qty} name={l.item.name} onChange={(q) => cart.setQty(l.id, q)} />
                ) : (
                  <span className="text-sm text-taupe tabular-nums">× {l.qty}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        {lines.length > 0 && (
          <dl className="mt-4 space-y-2 border-t border-ivory/12 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-taupe">Subtotal</dt><dd className="tabular-nums">{formatNaira(subtotal)}</dd></div>
            {fulfilment === "delivery" && (
              <div className="flex justify-between"><dt className="text-taupe">Delivery{zone ? `, ${zone.name}` : ""}</dt><dd className="tabular-nums">{zone ? formatNaira(fee) : "Choose area"}</dd></div>
            )}
            <div className="flex justify-between border-t border-ivory/12 pt-3 text-base"><dt>Total</dt><dd className="font-medium tabular-nums">{formatNaira(subtotal + fee)}</dd></div>
          </dl>
        )}
        {unavailable.length > 0 && <p className="mt-3 text-[13px] text-[#e6a894]">Dishes marked unavailable today will be left out.</p>}
        {step === "menu" ? (
          <button type="button" disabled={lines.length === unavailable.length} onClick={() => { setStep("checkout"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            className="btn-gold mt-5 hidden min-h-14 w-full disabled:opacity-50 md:inline-flex">
            Checkout
          </button>
        ) : (
          <button type="button" onClick={() => setStep("menu")} className="lnk eyebrow mt-5 inline-block">Edit basket</button>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {kitchen && (
        <p role="status" className={clsx("mb-6 flex items-center gap-2.5 text-sm", kitchen.open ? "text-ivory/80" : "text-[#e6c79a]")}>
          <span aria-hidden className={clsx("h-1.5 w-1.5 rounded-full", kitchen.open ? "bg-gold" : "bg-taupe")} />{kitchen.line}
        </p>
      )}
      {howBar}

      {step === "menu" ? (
        <div className="mt-10 grid gap-12 md:grid-cols-12 md:gap-6">
          <div className="min-w-0 md:col-span-7">
            <nav aria-label="Menu categories" className="no-scrollbar -mx-[22px] sticky top-0 z-10 flex gap-6 overflow-x-auto whitespace-nowrap border-b border-ivory/10 bg-midnight/95 px-[22px] backdrop-blur-sm md:mx-0 md:px-0">
              {groups.map((g) => (
                <a key={g.id} href={`#o-${g.slug}`} onClick={() => setCat(g.slug)}
                  className={clsx("flex-none border-b py-4 text-[11px] uppercase tracking-[0.22em]", cat === g.slug ? "border-gold text-ivory" : "border-transparent text-taupe")}>
                  {g.name}
                </a>
              ))}
            </nav>
            {groups.length === 0 && <p className="py-16 text-taupe">The menu is being refreshed. Please check back shortly.</p>}
            {groups.map((g) => (
              <section key={g.id} id={`o-${g.slug}`} aria-labelledby={`oh-${g.slug}`} className="scroll-mt-16 pt-10">
                <h2 id={`oh-${g.slug}`} className="font-display text-[34px] font-light">{g.name}</h2>
                <ul className="mt-2">
                  {g.items.map((i) => {
                    const q = cart.qtyOf(i.id);
                    return (
                      <li key={i.id} className={clsx("flex items-center gap-4 border-b border-ivory/10 py-4", !i.is_available && "opacity-50")}>
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-[21px] leading-tight">{i.name}</p>
                          <p className="mt-0.5 line-clamp-1 text-[13px] text-taupe">{i.description}</p>
                          <p className="mt-1 text-sm tabular-nums sm:hidden">{formatNaira(i.price_kobo)}</p>
                        </div>
                        <span className="hidden text-sm tabular-nums sm:inline">{formatNaira(i.price_kobo)}</span>
                        {!i.is_available ? (
                          <span className="w-[108px] text-right text-[10px] uppercase tracking-[0.18em] text-taupe">Unavailable</span>
                        ) : q > 0 ? (
                          <Stepper qty={q} name={i.name} onChange={(n) => cart.setQty(i.id, n)} />
                        ) : (
                          <button type="button" onClick={() => cart.add({ id: i.id, name: i.name, price_kobo: i.price_kobo })} aria-label={`Add ${i.name}`}
                            className="press h-11 w-[108px] border border-ivory/30 text-[11px] uppercase tracking-[0.2em] hover:border-gold hover:text-gold">Add</button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
          {summary}
        </div>
      ) : (
        <div className="mt-10 grid gap-12 md:grid-cols-12 md:gap-6">
          <form onSubmit={submit} noValidate className="min-w-0 md:col-span-7">
            <h2 className="font-display text-[32px] font-light md:text-[40px]">Checkout</h2>
            <div className="mt-8 grid gap-7 sm:grid-cols-2 sm:gap-x-6">
              <label className="block sm:col-span-2">
                <span className={tag}>FULL NAME</span>
                <input id="f-name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldBox} placeholder="Adaeze Okafor" />
              </label>
              <label className="block">
                <span className={tag}>PHONE</span>
                <input id="f-phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={fieldBox} placeholder="0803 000 0000" />
              </label>
              <label className="block">
                <span className={tag}>EMAIL</span>
                <input id="f-email" type="email" autoComplete="email" spellCheck={false} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={fieldBox} placeholder="you@example.com" />
              </label>
              {fulfilment === "delivery" && (
                <>
                  <label className="block sm:col-span-2">
                    <span className={tag}>DELIVERY ADDRESS</span>
                    <input id="f-address" autoComplete="street-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={fieldBox} placeholder="House number, street and estate" />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className={tag}>DIRECTIONS <span className="text-taupe">(OPTIONAL)</span></span>
                    <input id="f-addressNotes" value={form.addressNotes} onChange={(e) => setForm({ ...form, addressNotes: e.target.value })} className={fieldBox} placeholder="Gate colour, landmark, floor…" />
                  </label>
                </>
              )}
              <label className="block sm:col-span-2">
                <span className={tag}>NOTE FOR THE KITCHEN <span className="text-taupe">(OPTIONAL)</span></span>
                <input id="f-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={fieldBox} placeholder="Allergies, less pepper…" />
              </label>
            </div>

            <fieldset className="mt-10">
              <legend className={tag}>PAYMENT</legend>
              <div className="mt-3 space-y-2">
                <label className="flex min-h-14 cursor-pointer items-center gap-4 border border-ivory bg-ivory/[0.04] px-5">
                  <input type="radio" name="pay" defaultChecked className="accent-[#C6A46A]" />
                  <span>{fulfilment === "delivery" ? "Pay on delivery, cash or transfer" : "Pay at pickup, cash, card or transfer"}</span>
                </label>
                <label className="flex min-h-14 items-center gap-4 border border-ivory/15 px-5 text-taupe">
                  <input type="radio" name="pay" disabled />
                  <span>Pay online with card <span className="text-xs">· coming soon</span></span>
                </label>
              </div>
            </fieldset>

            {err && <p role="alert" className="mt-6 text-sm text-[#e6a894]">{err.message}</p>}
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <button type="submit" disabled={sending || !kitchen?.open || lines.length === unavailable.length}
                className="btn-gold min-h-14 px-10 disabled:opacity-60">
                {sending ? "Placing order…" : `Place order · ${formatNaira(subtotal + fee)}`}
              </button>
              {kitchen && !kitchen.open && <p className="text-[13px] text-taupe">{kitchen.line}</p>}
            </div>
          </form>
          {summary}
        </div>
      )}

      {/* Phone basket bar */}
      {step === "menu" && count > 0 && (
        <button type="button" onClick={() => { setStep("checkout"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
          className="press fixed inset-x-3 bottom-[84px] z-30 flex items-center justify-between gap-4 bg-ivory py-4 pl-6 pr-4 text-midnight shadow-[0_18px_40px_rgba(0,0,0,0.45)] md:hidden">
          <span className="text-sm"><span className="font-medium">{count} {count === 1 ? "item" : "items"}</span> · {formatNaira(subtotal + fee)}</span>
          <span className="bg-midnight px-4 py-3 text-[11px] uppercase tracking-[0.24em] text-ivory">Checkout</span>
        </button>
      )}
    </>
  );
}

function Stepper({ qty, name, onChange }: { qty: number; name: string; onChange: (q: number) => void }) {
  return (
    <div className="flex h-11 w-[108px] flex-none items-center justify-between border border-ivory/30" role="group" aria-label={`${name} quantity`}>
      <button type="button" onClick={() => onChange(qty - 1)} aria-label={qty === 1 ? `Remove ${name}` : `One less ${name}`} className="press h-full w-9 text-lg">−</button>
      <output aria-live="polite" className="text-sm tabular-nums">{qty}</output>
      <button type="button" onClick={() => onChange(qty + 1)} disabled={qty >= 20} aria-label={`One more ${name}`} className="press h-full w-9 text-lg disabled:opacity-30">+</button>
    </div>
  );
}
