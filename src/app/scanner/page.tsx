import { Scanner } from "@/components/Scanner";
import { DashboardShell } from "@/components/DashboardShell";
export default function Page() {
  return (
    <DashboardShell role="admin" standalone>
      <Scanner />
    </DashboardShell>
  );
}
