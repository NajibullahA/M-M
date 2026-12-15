import { AdminPlaceholder } from "@/components/admin/admin-placeholder";
import { de } from "@/messages/de";

export default function AdminSettingsPage() {
  return (
    <AdminPlaceholder
      title={de.admin.nav.settings}
      description={de.admin.placeholders.settings}
    />
  );
}
