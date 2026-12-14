export default function Loading() {
  return (
    <main className="site-container flex-1 py-12">
      <div className="bg-charcoal/8 h-28 max-w-xl animate-pulse rounded-3xl" />
      <div className="bg-charcoal/8 mt-10 h-14 animate-pulse rounded-2xl" />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="bg-charcoal/8 h-80 animate-pulse rounded-3xl"
          />
        ))}
      </div>
    </main>
  );
}
