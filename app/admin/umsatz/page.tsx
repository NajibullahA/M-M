import { AdminPlaceholder } from "@/components/admin/admin-placeholder";
import { de } from "@/messages/de";

export default function AdminRevenuePage() {
  return (
    <AdminPlaceholder
      title={de.admin.nav.revenue}
      description={de.admin.placeholders.revenue}
    />
  );
}
