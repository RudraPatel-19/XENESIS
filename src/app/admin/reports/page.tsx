import { AdminReportBuilder } from "@/components/ReportBuilder";
import { Analytics } from "@/components/Analytics";
import { DashboardShell } from "@/components/DashboardShell";
export default function Page() {
  return (
    <DashboardShell role="admin">
      <Analytics page="reports" reportBuilder={<AdminReportBuilder />} />
    </DashboardShell>
  );
}
