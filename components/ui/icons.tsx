// Thin stroke icons drawn for AURÉLLE. Decorative, so hidden from screen readers;
// the link or button around each icon carries the accessible name.
type P = { size?: number; className?: string };
const base = (size: number) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const, "aria-hidden": true,
});

export const HomeIcon = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" /></svg>
);
export const MenuBookIcon = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}><path d="M6 3h11a1 1 0 0 1 1 1v17l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1z" /><path d="M9 8h6M9 12h6" /></svg>
);
export const CalendarIcon = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}><rect x="4" y="5" width="16" height="15" rx="1" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>
);
export const BagIcon = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}><path d="M6 8h12l-1 12H7z" /><path d="M9 8a3 3 0 0 1 6 0" /></svg>
);
export const PinIcon = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}><path d="M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11z" /><circle cx="12" cy="10" r="2" /></svg>
);
export const InstagramIcon = ({ size = 18, className }: P) => (
  <svg {...base(size)} className={className}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" /></svg>
);
export const FacebookIcon = ({ size = 18, className }: P) => (
  <svg {...base(size)} className={className}><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" /></svg>
);
export const XIcon = ({ size = 16, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 4l16 16M20 4L4 20" /></svg>
);
export const PlateIcon = ({ size = 44, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 44 44" fill="none" stroke="rgba(198,164,106,0.5)" strokeWidth={1} aria-hidden className={className}>
    <circle cx="22" cy="22" r="19" /><circle cx="22" cy="22" r="12" />
  </svg>
);
