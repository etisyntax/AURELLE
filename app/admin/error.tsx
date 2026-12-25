"use client";

// Shown when a staff screen can't load its data, instead of an empty list that
// would look like "no orders". Retry runs the page again.
export default function StaffError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60svh] max-w-xl flex-col justify-center px-6 py-16 text-center">
      <p className="text-[10px] tracking-[0.3em] text-gold">COULDN&rsquo;T LOAD</p>
      <h1 className="mt-4 text-[36px]">This screen didn&rsquo;t load.</h1>
      <p className="mt-3 text-sm text-ivory/65">Check the connection and try again. If it keeps happening, tell the manager.</p>
      <button type="button" onClick={reset} className="btn-gold mx-auto mt-8">Try again</button>
    </main>
  );
}
