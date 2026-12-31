import AppShell from "@/components/AppShell";
import EmployeeForm from "@/components/EmployeeForm";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Add employee | HR & Attendance" };

export default async function NewEmployeePage() {
  const user = await requireUser("admin");
  return (
    <AppShell user={user}>
      <PageHeader
        title="Add employee"
        description="They get an employee ID and a temporary password to log in with."
        back={{ href: "/admin", label: "Employees" }}
      />
      <EmployeeForm />
    </AppShell>
  );
}
