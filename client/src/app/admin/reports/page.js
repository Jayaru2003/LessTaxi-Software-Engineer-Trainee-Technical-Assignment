import Form from "next/form";
import AppShell from "@/components/AppShell";
import MonthlyAttendance from "@/components/MonthlyAttendance";
import SubmitButton from "@/components/SubmitButton";
import {
  ButtonLink,
  EmptyState,
  inputClass,
  PageHeader,
} from "@/components/ui";
import { isMonth } from "@/lib/dates";
import { reportPath } from "@/lib/routes";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Attendance report | HR & Attendance" };

export default async function ReportPage({ searchParams }) {
  const user = await requireUser("admin");
  const { employee: employeeParam, month: monthParam } = await searchParams;
  const { employees } = await apiGet("/employees");

  // Unknown employees and malformed months are treated as not chosen.
  const selected = employees.find(({ id }) => id === employeeParam);
  const month = isMonth(monthParam) ? monthParam : null;
  const report =
    selected &&
    (await apiGet(
      `/reports/attendance?${new URLSearchParams({
        employeeId: selected.id,
        ...(month && { month }),
      })}`,
    ));

  return (
    <AppShell user={user}>
      <PageHeader title="Attendance report">
        {selected && (
          <ButtonLink
            href={`/admin/sessions/new?employee=${selected.id}`}
            variant="secondary"
          >
            Add missing session
          </ButtonLink>
        )}
      </PageHeader>

      {employees.length === 0 ? (
        <EmptyState
          title="No employees yet"
          action={
            <ButtonLink href="/admin/employees/new">Add employee</ButtonLink>
          }
        >
          Reports appear here once there is someone to report on.
        </EmptyState>
      ) : (
        <Form action="/admin/reports">
          <label htmlFor="employee" className="block text-sm font-semibold">
            Employee
          </label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <select
              key={selected?.id}
              id="employee"
              name="employee"
              required
              defaultValue={selected?.id ?? ""}
              className={`${inputClass} min-w-0 flex-1 border-field sm:max-w-sm`}
            >
              <option value="" disabled>
                Choose an employee
              </option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.employeeId} {employee.fullName}
                  {employee.isActive ? "" : " (deactivated)"}
                </option>
              ))}
            </select>
            {/* Keeps the chosen month when switching employee. */}
            {month && <input type="hidden" name="month" value={month} />}
            <SubmitButton>Show report</SubmitButton>
          </div>
        </Form>
      )}

      {report && (
        <div className="mt-10">
          <MonthlyAttendance
            canCorrect
            title={report.employee.fullName}
            attendance={report}
            hrefForMonth={(target) => reportPath(report.employee.id, target)}
          />
        </div>
      )}
      {employees.length > 0 && !report && (
        <div className="mt-8">
          <EmptyState title="Choose an employee">
            Their sessions, daily totals and monthly total will appear here.
          </EmptyState>
        </div>
      )}
    </AppShell>
  );
}
