"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// The basket lives in this browser only. It stores item ids, quantities and the
// price shown at the time, for display. The real total is always recalculated
// by the database when an order is placed, so editing storage changes nothing.
export type CartLine = { id: string; name: string; price_kobo: number; qty: number };
type Cart = {
  lines: CartLine[];
  count: number;
  total: number;
  qtyOf: (id: string) => number;
  add: (item: Omit<CartLine, "qty">) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
};

const KEY = "aurelle.cart.v1";
const MAX_QTY = 20;
const CartContext = createContext<Cart | null>(null);

function read(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((l) => typeof l?.id === "string" && Number.isInteger(l?.qty) && l.qty > 0 && Number.isInteger(l?.price_kobo))
      : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => { setLines(read()); setReady(true); }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* private mode: keep it in memory */ }
  }, [lines, ready]);

  const add = useCallback((item: Omit<CartLine, "qty">) => {
    setLines((prev) => {
      const found = prev.find((l) => l.id === item.id);
      if (found) return prev.map((l) => (l.id === item.id ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l));
      return [...prev, { ...item, qty: 1 }];
    });
  }, []);

  const setQty = useCallback((id: string, qty: number) => {
    setLines((prev) => (qty <= 0 ? prev.filter((l) => l.id !== id) : prev.map((l) => (l.id === id ? { ...l, qty: Math.min(MAX_QTY, qty) } : l))));
  }, []);

  const value = useMemo<Cart>(() => ({
    lines,
    count: lines.reduce((a, l) => a + l.qty, 0),
    total: lines.reduce((a, l) => a + l.qty * l.price_kobo, 0),
    qtyOf: (id) => lines.find((l) => l.id === id)?.qty ?? 0,
    add,
    setQty,
    clear: () => setLines([]),
  }), [lines, add, setQty]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
