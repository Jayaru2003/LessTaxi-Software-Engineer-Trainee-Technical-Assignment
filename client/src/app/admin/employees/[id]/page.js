import AppShell from "@/components/AppShell";
import EmployeeActions from "@/components/EmployeeActions";
import { BackLink, ButtonLink, StatusBadge } from "@/components/ui";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Employee profile | HR & Attendance" };

export default async function EmployeePage({ params }) {
  const user = await requireUser("admin");
  const { id } = await params;
  const { employee } = await apiGet(`/employees/${encodeURIComponent(id)}`);

  const details = [
    ["Employee ID", employee.employeeId],
    ["Email", employee.email],
    ["Phone", employee.phone],
    ["Department", employee.department],
    ["Designation", employee.designation],
    [
      "Password",
      employee.mustChangePassword
        ? "Temporary, not changed yet"
        : "Set by the employee",
    ],
  ];

  return (
    <AppShell user={user}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h1 className="min-w-0 text-2xl font-semibold break-words">
            {employee.fullName}
          </h1>
          <StatusBadge isActive={employee.isActive} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink
            href={`/admin/reports?employee=${employee.id}`}
            variant="secondary"
          >
            Attendance report
          </ButtonLink>
          <ButtonLink
            href={`/admin/employees/${employee.id}/edit`}
            variant="secondary"
          >
            Edit details
          </ButtonLink>
        </div>
      </div>

      <dl className="mt-6 grid gap-x-8 gap-y-4 rounded-lg border border-slate-200 bg-white p-6 sm:grid-cols-2">
        {details.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="mt-0.5 break-words">{value}</dd>
          </div>
        ))}
      </dl>

      <EmployeeActions employee={employee} />

      <p className="mt-6">
        <BackLink href="/admin">Back to employees</BackLink>
      </p>
    </AppShell>
  );
}
