export const metadata = { title: "Games | Xenesis Admin" };
import { Management } from "@/components/Management";
import { DashboardShell } from "@/components/DashboardShell";
export default function Page() {
  return (
    <DashboardShell role="admin">
      <Management page="games" />
    </DashboardShell>
  );
}
