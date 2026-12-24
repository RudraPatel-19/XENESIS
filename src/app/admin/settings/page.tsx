export const metadata = { title: "Site controls | Xenesis Admin" };
import { Management } from "@/components/Management";
import { DashboardShell } from "@/components/DashboardShell";
export default function Page() {
  return (
    <DashboardShell role="admin">
      <Management page="settings" />
    </DashboardShell>
  );
}
