import { SiteHeader } from "@/components/layout/SiteHeader";

// Shared layout for the privacy notice and terms: a contents list beside
// readable text at a comfortable line length.
export function LegalPage({ eyebrow, title, updated, sections, intro }: {
  eyebrow: string; title: string; updated: string; intro: React.ReactNode;
  sections: { id: string; title: string; body: React.ReactNode }[];
}) {
  return (
    <>
      <SiteHeader />
      <section className="wrap pb-10 pt-14 md:pb-14 md:pt-20">
        <p className="eyebrow tracking-[0.3em] text-gold">{eyebrow}</p>
        <h1 className="mt-4 font-display text-[48px] font-light leading-[0.95] md:text-[80px]">{title}</h1>
        <p className="mt-5 text-sm text-taupe">Last updated {updated}</p>
      </section>
      <main className="wrap grid gap-12 pb-32 md:grid-cols-12 md:gap-6 md:pb-40">
        <nav aria-label="On this page" className="md:sticky md:top-8 md:col-span-3 md:self-start">
          <p className="text-[10px] tracking-[0.3em] text-gold">ON THIS PAGE</p>
          <ol className="mt-4 space-y-2 text-sm">
            {sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="lnk hit text-ivory/75">{s.title}</a></li>)}
          </ol>
        </nav>
        <article className="max-w-[680px] md:col-span-8 md:col-start-5 [&_a]:underline [&_a]:decoration-ivory/30 [&_a]:underline-offset-4 [&_li]:mt-2 [&_p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-5">
          <div className="text-ivory/85">{intro}</div>
          {sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="scroll-mt-8 border-t border-ivory/12 pt-10 mt-10 text-ivory/80">
              <h2 id={`${s.id}-h`} className="font-display text-[30px] font-light leading-tight text-ivory">{s.title}</h2>
              {s.body}
            </section>
          ))}
        </article>
      </main>
    </>
  );
}
