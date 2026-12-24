import { Analytics } from "@/components/Analytics";
import { DashboardShell } from "@/components/DashboardShell";
export default function Page() {
  return (
    <DashboardShell role="admin">
      <Analytics page="analytics" />
    </DashboardShell>
  );
}
