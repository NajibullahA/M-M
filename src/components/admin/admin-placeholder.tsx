import { Card } from "@/components/ui/card";

export function AdminPlaceholder({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <main id="main-content">
      <h1 className="font-display text-5xl">{title}</h1>
      <Card className="mt-6">
        <p className="text-charcoal/65">{description}</p>
      </Card>
    </main>
  );
}
