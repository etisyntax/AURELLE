import { Photo } from "@/components/ui/Photo";
import { clsx } from "clsx";

// A photograph, or until one is uploaded, a quiet labelled placeholder in the
// same spot so the layout never jumps. Real photos fade in over a tinted base.
export function Picture({ src, alt, label, className, tone = "dark", sizes = "100vw", priority, labelPosition = "bottom-left", labelClassName }: {
  src?: string | null; alt: string; label: string; className?: string;
  tone?: "dark" | "light" | "brown"; sizes?: string; priority?: boolean;
  labelPosition?: "bottom-left" | "top-right" | "top-left"; labelClassName?: string;
}) {
  const bg = tone === "light" ? "bg-[#e5dccd] text-brown" : tone === "brown" ? "bg-[#2a1f1a] text-[#8a7f72]" : "bg-[#17120f] text-[#6f665b]";
  const pos = labelPosition === "top-right" ? "items-start justify-end" : labelPosition === "top-left" ? "items-start justify-start" : "items-end justify-start";
  return (
    <div className={clsx("relative overflow-hidden", bg, className)}>
      {src ? (
        <Photo src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div role="img" aria-label={alt} className={clsx("absolute inset-0 flex p-5 text-[10px] uppercase tracking-[0.24em]", pos, labelClassName)}>
          {label}
        </div>
      )}
    </div>
  );
}
