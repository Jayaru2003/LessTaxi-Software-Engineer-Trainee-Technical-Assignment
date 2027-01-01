import AppShell from "@/components/AppShell";
import EmployeeActions from "@/components/EmployeeActions";
import PhotoActions from "@/components/PhotoActions";
import RequiredHours from "@/components/RequiredHours";
import { Avatar, BackLink, ButtonLink, StatusBadge } from "@/components/ui";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Employee profile | HR & Attendance" };

export default async function EmployeePage({ params }) {
  const user = await requireUser("admin");
  const { id } = await params;
  const { employee, requiredHours } = await apiGet(
    `/employees/${encodeURIComponent(id)}`,
  );

  const details = [
    ["Employee ID", employee.employeeId],
    ["Email", employee.email],
    ["Phone", employee.phone],
    ["Department", employee.department],
    ["Designation", employee.designation],
  ];

  return (
    <AppShell user={user}>
      <BackLink href="/admin">Employees</BackLink>
      <div className="mt-1 mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar employee={employee} className="size-24 text-3xl" />
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-semibold break-words">
              {employee.fullName}
            </h1>
            <StatusBadge isActive={employee.isActive} />
            <PhotoActions employee={employee} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink
            href={`/admin/employees/${employee.id}/edit`}
            variant="secondary"
          >
            Edit details
          </ButtonLink>
          <ButtonLink
            href={`/admin/messages/${employee.id}`}
            variant="secondary"
          >
            Message
          </ButtonLink>
          <ButtonLink href={`/admin/reports?employee=${employee.id}`}>
            Attendance report
          </ButtonLink>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section
          aria-labelledby="details-heading"
          className="rounded-xl border border-line bg-white p-6"
        >
          <h2
            id="details-heading"
            className="font-display text-xl font-semibold"
          >
            Details
          </h2>
          <dl className="mt-3 divide-y divide-line">
            {details.map(([label, value]) => (
              <div
                key={label}
                className="grid gap-x-6 py-3 last:pb-0 sm:grid-cols-[8rem_minmax(0,1fr)]"
              >
                <dt className="text-muted">{label}</dt>
                <dd className="font-medium break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="space-y-6">
          <RequiredHours employeeId={employee.id} requiredHours={requiredHours} />
          <EmployeeActions employee={employee} />
        </div>
      </div>
    </AppShell>
  );
}
