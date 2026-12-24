import { Management } from "@/components/Management";
import { DashboardShell } from "@/components/DashboardShell";
export default function Page() {
  return (
    <DashboardShell role="teacher">
      <Management page="registrations" />
    </DashboardShell>
  );
}
