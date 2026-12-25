"use client";

import { useEffect, useRef } from "react";

// Opens the print dialog once the statement has loaded. "Save as PDF" there
// turns it into a PDF on a laptop or a phone. The button reopens it.
export function PrintButton() {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, []);
  return (
    <button type="button" onClick={() => window.print()} className="btn-gold min-h-11 px-6">Save as PDF</button>
  );
}
