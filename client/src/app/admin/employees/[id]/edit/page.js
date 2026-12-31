import AppShell from "@/components/AppShell";
import EmployeeForm from "@/components/EmployeeForm";
import { PageHeader } from "@/components/ui";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Edit employee | HR & Attendance" };

export default async function EditEmployeePage({ params }) {
  const user = await requireUser("admin");
  const { id } = await params;
  const { employee } = await apiGet(`/employees/${encodeURIComponent(id)}`);

  return (
    <AppShell user={user}>
      <PageHeader
        title={`Edit ${employee.fullName}`}
        back={{
          href: `/admin/employees/${employee.id}`,
          label: "Employee profile",
        }}
      />
      <EmployeeForm employee={employee} />
    </AppShell>
  );
}
