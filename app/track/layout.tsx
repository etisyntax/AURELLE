import type { Metadata } from "next";

// Tracking links are private: keep them out of search engines.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function TrackLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
