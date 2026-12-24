import { Matches } from "@/components/Matches";
import { DashboardShell } from "@/components/DashboardShell";
export default function Page() {
  return (
    <DashboardShell role="organizer">
      <Matches canEdit />
    </DashboardShell>
  );
}
