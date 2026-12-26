"use client";

import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { Phone } from "lucide-react";

/** 0803 000 0000 or +234 803 000 0000, as WhatsApp wants it: 2348030000000. */
function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? "234" + digits.slice(1) : digits;
}

// On a phone or tablet the button dials straight away. A laptop usually has
// nothing to dial with, so there it shows the number, WhatsApp and a copy button.
export function CallButton({ name, phone }: { name: string; phone: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLAnchorElement>(null);
  const tel = `tel:${phone.replace(/\s/g, "")}`;

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(phone); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked: the number is on screen to read */ }
  };

  const action = "press flex min-h-11 items-center justify-center border border-ivory/20 px-3 text-sm text-ivory/90 hover:border-gold hover:text-gold";
  return (
    <div ref={box} className="relative shrink-0">
      <a ref={trigger} href={tel} aria-label={`Contact ${name}`} aria-expanded={open}
        onClick={(e) => {
          if (window.matchMedia("(pointer: coarse)").matches) return;
          e.preventDefault();
          setOpen((v) => !v);
        }}
        className={clsx("press grid h-12 w-12 place-items-center border hover:border-gold hover:text-gold", open ? "border-gold text-gold" : "border-ivory/15 text-ivory/80")}>
        <Phone size={16} strokeWidth={1.5} aria-hidden />
      </a>
      {open && (
        <div role="group" aria-label={`Contact ${name}`} className="absolute bottom-full right-0 z-30 mb-2 w-60 border border-gold/60 bg-[#1b1a19] p-4 shadow-[0_12px_32px_rgb(0_0_0/0.6)]">
          <p className="truncate text-xs text-ivory/60">{name}</p>
          <p className="mt-1 select-all text-lg tabular-nums text-ivory">{phone}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a href={`https://wa.me/${whatsappNumber(phone)}`} target="_blank" rel="noreferrer" className={action}>WhatsApp</a>
            <button type="button" onClick={copy} className={action}><span aria-live="polite">{copied ? "Copied" : "Copy"}</span></button>
          </div>
        </div>
      )}
    </div>
  );
}
