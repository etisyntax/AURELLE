"use client";

import { useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { clsx } from "clsx";

type Variant = "gold" | "outline" | "ghost";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  variant?: Variant;
  loadingLabel?: string;
  children: ReactNode;
  // Async actions (Pay, Place order, Request booking) lock the button until they finish.
  onAction?: () => Promise<unknown> | unknown;
};

const styles: Record<Variant, string> = {
  gold: "bg-gold text-midnight hover:bg-ivory",
  outline: "border border-ivory/40 text-ivory hover:border-gold hover:text-gold",
  ghost: "text-ivory underline-offset-8 hover:underline hover:decoration-gold",
};

// Every action button on the site uses this. A ref (not just state) guards the
// lock, so two taps inside the same frame can't both get through.
export function Button({ variant = "gold", loadingLabel = "Please wait", onAction, disabled, className, children, ...rest }: Props) {
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    if (!onAction || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await onAction();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <button
      {...rest}
      onClick={onAction ? handleClick : undefined}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={clsx(
        "label inline-flex min-h-12 items-center justify-center px-8 transition-colors duration-300 ease-[var(--ease-editorial)]",
        "disabled:cursor-not-allowed disabled:opacity-60",
        styles[variant],
        className,
      )}
    >
      {busy ? loadingLabel : children}
    </button>
  );
}
