import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/guards";
import { getMessages } from "@/lib/data/admin";
import { MessagesList } from "@/components/admin/MessagesList";

export const metadata: Metadata = { title: "Messages" };

export default async function Page({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const sp = await searchParams;
  await requireRole(["admin"], "/admin/messages");
  const show = sp.show === "all" ? "all" : "open";
  const messages = await getMessages(show);

  return (
    <main className="mx-auto max-w-[900px] px-5 pb-16 pt-8 md:px-8">
      <p className="text-[10px] tracking-[0.3em] text-gold">CONTACT AND EVENTS</p>
      <h1 className="mb-8 mt-2 text-[40px] md:text-[48px]">Messages</h1>
      <MessagesList messages={messages} show={show} />
    </main>
  );
}
