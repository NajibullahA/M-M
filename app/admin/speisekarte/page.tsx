import { AdminPlaceholder } from "@/components/admin/admin-placeholder";
import { de } from "@/messages/de";

export default function AdminMenuPage() {
  return (
    <AdminPlaceholder
      title={de.admin.nav.menu}
      description={de.admin.placeholders.menu}
    />
  );
}
