import { Student } from "@/components/Student";
import { DashboardShell } from "@/components/DashboardShell";
export default function Page() {
  return (
    <DashboardShell role="student">
      <Student page="registrations" />
    </DashboardShell>
  );
}
