import { formatEuro } from "@/lib/money";
import { formatPhone, phoneHref } from "@/lib/phone";
import { de } from "@/messages/de";

export function DeliveryContact({
  phone,
  deliveryFeeCents,
}: {
  phone: string | null;
  deliveryFeeCents: number;
}) {
  return (
    <div className="text-charcoal/65 grid gap-1 text-sm">
      <p>{de.ordering.service.deliveryQuestion}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 font-bold">
        {phone && (
          <a
            href={phoneHref(phone)}
            className="text-ember focus-visible:outline-ember rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {formatPhone(phone)}
          </a>
        )}
        <span>
          {de.ordering.service.deliveryFee.replace(
            "{fee}",
            formatEuro(deliveryFeeCents),
          )}
        </span>
      </div>
    </div>
  );
}
