import Form from "next/form";
import AppShell from "@/components/AppShell";
import MonthlyAttendance from "@/components/MonthlyAttendance";
import SubmitButton from "@/components/SubmitButton";
import { ButtonLink } from "@/components/ui";
import { isMonth } from "@/lib/dates";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Attendance report | HR & Attendance" };

function reportHref(employeeId, month) {
  return `/admin/reports?${new URLSearchParams({ employee: employeeId, month })}`;
}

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
      <h1 className="text-2xl font-semibold">Attendance report</h1>

      {employees.length === 0 ? (
        <div className="mt-6 space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <p className="text-slate-600">
            There are no employees to report on yet.
          </p>
          <ButtonLink href="/admin/employees/new">Add employee</ButtonLink>
        </div>
      ) : (
        <Form action="/admin/reports" className="mt-6">
          <label htmlFor="employee" className="block text-sm font-medium">
            Employee
          </label>
          <div className="mt-1 flex flex-wrap gap-2">
            <select
              key={selected?.id}
              id="employee"
              name="employee"
              required
              defaultValue={selected?.id ?? ""}
              className="h-11 min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 text-base focus:outline-2 focus:outline-blue-900 sm:max-w-sm"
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
        <MonthlyAttendance
          title={report.employee.fullName}
          attendance={report}
          hrefForMonth={(target) => reportHref(report.employee.id, target)}
        />
      )}
    </AppShell>
  );
}
