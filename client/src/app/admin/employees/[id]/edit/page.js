import AppShell from "@/components/AppShell";
import EmployeeForm from "@/components/EmployeeForm";
import { BackLink } from "@/components/ui";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Edit employee | HR & Attendance" };

export default async function EditEmployeePage({ params }) {
  const user = await requireUser("admin");
  const { id } = await params;
  const { employee } = await apiGet(`/employees/${encodeURIComponent(id)}`);

  return (
    <AppShell user={user}>
      <h1 className="mb-6 text-2xl font-semibold break-words">
        Edit {employee.fullName}
      </h1>
      <EmployeeForm employee={employee} />
      <p className="mt-6">
        <BackLink href={`/admin/employees/${employee.id}`}>
          Cancel and go back
        </BackLink>
      </p>
    </AppShell>
  );
}
