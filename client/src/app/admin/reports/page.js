import Form from "next/form";
import AppShell from "@/components/AppShell";
import AttendanceHistory from "@/components/AttendanceHistory";
import SubmitButton from "@/components/SubmitButton";
import {
  ButtonLink,
  EmptyState,
  inputClass,
  PageHeader,
} from "@/components/ui";
import { readPeriod } from "@/lib/period";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Attendance report | HR & Attendance" };

export default async function ReportPage({ searchParams }) {
  const user = await requireUser("admin");
  const params = await searchParams;
  const { employees } = await apiGet("/employees");

  // Unknown employees and malformed dates are treated as not chosen.
  const selected = employees.find(({ id }) => id === params.employee);
  const chosen = readPeriod(params);
  const report =
    selected &&
    (await apiGet(
      `/reports/attendance?${new URLSearchParams({
        employeeId: selected.id,
        ...(chosen && { [chosen.period]: chosen.value }),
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
            {/* Keeps the chosen day, month or year when switching employee. */}
            {chosen && (
              <input type="hidden" name={chosen.period} value={chosen.value} />
            )}
            <SubmitButton>Show report</SubmitButton>
          </div>
        </Form>
      )}

      {report && (
        <div className="mt-10">
          <AttendanceHistory
            canCorrect
            title={report.employee.fullName}
            attendance={report}
            path="/admin/reports"
            params={{ employee: report.employee.id }}
          />
        </div>
      )}
      {employees.length > 0 && !report && (
        <div className="mt-8">
          <EmptyState title="Choose an employee">
            Their sessions and totals by day, month or year will appear here.
          </EmptyState>
        </div>
      )}
    </AppShell>
  );
}
