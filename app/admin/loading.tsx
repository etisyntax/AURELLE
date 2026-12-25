// Shown instantly while a staff screen loads, so a tap on Bookings, Orders or
// Menu changes the screen at once instead of seeming to do nothing.
export default function Loading() {
  return (
    <main className="mx-auto max-w-[1400px] px-5 pb-16 pt-8 md:px-8" aria-busy="true" aria-label="Loading">
      <div className="h-3 w-24 animate-pulse bg-ivory/10" />
      <div className="mt-4 h-10 w-48 animate-pulse bg-ivory/10" />
      <div className="mt-10 grid gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-48 animate-pulse border border-ivory/10 bg-ivory/[0.03]" />)}
      </div>
    </main>
  );
}
