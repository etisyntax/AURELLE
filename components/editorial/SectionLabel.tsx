import { clsx } from "clsx";

// "I —— THE HOUSE": the numbered section label used across the site.
export function SectionLabel({ no, children, tone = "gold", center = false }: {
  no?: string; children: React.ReactNode; tone?: "gold" | "brown"; center?: boolean;
}) {
  return (
    <div className={clsx("eyebrow flex items-center gap-3.5", center && "justify-center", tone === "gold" ? "text-gold" : "text-brown")}>
      {no && <span>{no}</span>}
      <span aria-hidden className={clsx("h-px w-6", tone === "gold" ? "bg-gold" : "bg-brown")} />
      <span>{children}</span>
    </div>
  );
}
