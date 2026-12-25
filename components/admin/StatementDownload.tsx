"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { Download } from "lucide-react";

type Preset = "this" | "last" | "3m" | "custom";

const iso = (d: Date) => d.toISOString().slice(0, 10);

// Lagos "today" and month boundaries, worked out from a fixed +1 hour.
function presetDates(p: Exclude<Preset, "custom">, today: string) {
  const t = new Date(`${today}T12:00:00Z`);
  const y = t.getUTCFullYear(), m = t.getUTCMonth();
  if (p === "this") return { from: iso(new Date(Date.UTC(y, m, 1))), to: today };
  if (p === "last") return { from: iso(new Date(Date.UTC(y, m - 1, 1))), to: iso(new Date(Date.UTC(y, m, 0))) };
  return { from: iso(new Date(Date.UTC(y, m - 2, 1))), to: today };
}

// The statement download, like a bank app's: pick a period, then a format.
export function StatementDownload({ today, branch, branchCity }: { today: string; branch: string | null; branchCity: string | null }) {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<Preset>("this");
  const [custom, setCustom] = useState(presetDates("this", today));

  const range = preset === "custom" ? custom : presetDates(preset, today);
  const days = (new Date(range.to).getTime() - new Date(range.from).getTime()) / 864e5;
  const problem = !range.from || !range.to ? "Choose both dates." : days < 0 ? "The start date is after the end date." : days > 370 ? "Choose up to a year at a time." : range.to > today ? "The end date can't be in the future." : null;
  const q = new URLSearchParams({ from: range.from, to: range.to, ...(branch ? { branch } : {}) }).toString();

  const field = "mt-1.5 w-full border-b border-ivory/25 bg-transparent py-2 text-base text-ivory focus:border-gold focus:outline-none [color-scheme:dark]";

  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="press inline-flex min-h-10 items-center gap-2 border border-ivory/15 px-3 text-sm text-ivory/85 hover:border-gold hover:text-gold">
        <Download size={14} aria-hidden /> Download statement
      </button>

      {open && (
        <div className="mt-3 border border-ivory/15 p-5 md:w-[460px]">
          <p className="text-sm text-ivory">Statement for {branchCity ? `${branchCity}` : "all kitchens"}</p>
          <div role="radiogroup" aria-label="Period" className="mt-4 flex flex-wrap gap-2 text-xs">
            {([["this", "This month"], ["last", "Last month"], ["3m", "Last 3 months"], ["custom", "Choose dates"]] as const).map(([v, label]) => (
              <button key={v} type="button" role="radio" aria-checked={preset === v} onClick={() => setPreset(v)}
                className={clsx("press min-h-10 border px-3", preset === v ? "border-ivory bg-ivory text-midnight" : "border-ivory/15 text-ivory/70")}>{label}</button>
            ))}
          </div>

          {preset === "custom" ? (
            <div className="mt-4 grid grid-cols-2 gap-4">
              <label className="block"><span className="text-[10px] tracking-[0.3em] text-gold">FROM</span>
                <input type="date" value={custom.from} max={today} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className={field} /></label>
              <label className="block"><span className="text-[10px] tracking-[0.3em] text-gold">TO</span>
                <input type="date" value={custom.to} max={today} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className={field} /></label>
            </div>
          ) : (
            <p className="mt-4 text-sm tabular-nums text-ivory/70">{range.from} to {range.to}</p>
          )}

          {problem ? (
            <p role="alert" className="mt-4 text-sm text-gold">{problem}</p>
          ) : (
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={`/admin/statement?${q}`} className="btn-gold min-h-11 flex-1 px-4" download>Excel</a>
              <a href={`/admin/statement/print?${q}`} className="btn-line min-h-11 flex-1 px-4 text-ivory">PDF</a>
            </div>
          )}
          <p className="mt-3 text-xs text-ivory/45">Excel opens in Excel, Google Sheets or Numbers. PDF opens a statement you can save or share.</p>
        </div>
      )}
    </div>
  );
}
