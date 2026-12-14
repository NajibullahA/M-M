import { LocationCardsSkeleton } from "@/components/location-card";

export default function Loading() {
  return (
    <main className="site-container flex-1 py-20">
      <div className="bg-charcoal/8 mx-auto mb-10 h-24 max-w-xl animate-pulse rounded-3xl" />
      <LocationCardsSkeleton />
    </main>
  );
}
