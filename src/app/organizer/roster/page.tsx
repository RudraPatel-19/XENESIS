import { Organizer } from "@/components/Organizer";
import { DashboardShell } from "@/components/DashboardShell";
export default function Page() {
  return (
    <DashboardShell role="organizer">
      <Organizer page="roster" />
    </DashboardShell>
  );
}
