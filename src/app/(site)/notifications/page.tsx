import RequireAuth from "@/components/auth/RequireAuth";
import NotificationInbox from "@/components/notifications/NotificationInbox";
import AdSlot from "@/components/ui/AdSlot";

export default function Page() {
  return (
    <RequireAuth>
      <NotificationInbox />
      <AdSlot format="slim" />
    </RequireAuth>
  );
}
