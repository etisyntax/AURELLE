import { CartProvider } from "@/components/cart/CartProvider";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { BottomNav } from "@/components/layout/BottomNav";
import { getBranches } from "@/lib/data/public";

// Public website shell: footer and phone bar on every page, and the basket
// shared between the menu and the order page.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const branches = await getBranches();
  return (
    <CartProvider>
      {children}
      <SiteFooter branches={branches} />
      <BottomNav />
    </CartProvider>
  );
}
