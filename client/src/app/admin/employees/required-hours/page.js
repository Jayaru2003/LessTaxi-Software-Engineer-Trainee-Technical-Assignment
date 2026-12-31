import AllRequiredHours from "@/components/AllRequiredHours";
import AppShell from "@/components/AppShell";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { formatDuration } from "@/lib/dates";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Set required hours | HR & Attendance" };

export default async function AllRequiredHoursPage() {
  const user = await requireUser("admin");
  const { today, employees, groups } = await apiGet("/employees/required-hours");

  return (
    <AppShell user={user}>
      <PageHeader
        title="Set required hours"
        description="Change the hours per day for all employees at once."
        back={{ href: "/admin", label: "Employees" }}
      />
      {employees === 0 ? (
        <EmptyState
          title="No employees yet"
          action={
            <ButtonLink href="/admin/employees/new">Add employee</ButtonLink>
          }
        >
          Add the first one before setting hours.
        </EmptyState>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <AllRequiredHours
            today={today}
            employees={employees}
            minutesPerDay={groups[0].minutesPerDay}
          />
          <section
            aria-labelledby="current-heading"
            className="rounded-xl border border-line bg-white p-6"
          >
            <h2
              id="current-heading"
              className="font-display text-xl font-semibold"
            >
              Hours today
            </h2>
            <dl className="mt-3 divide-y divide-line">
              {groups.map((group) => (
                <div
                  key={group.minutesPerDay}
                  className="flex justify-between gap-4 py-2.5 tabular-nums"
                >
                  <dt className="font-semibold">
                    {formatDuration(group.minutesPerDay)}
                  </dt>
                  <dd className="text-muted">
                    {group.employees}{" "}
                    {group.employees === 1 ? "employee" : "employees"}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-muted">
              Setting hours for everyone replaces hours set for one person, from
              the date you choose. Deactivated employees are included. Employees
              you add later start at 8 hours.
            </p>
          </section>
        </div>
      )}
    </AppShell>
  );
}
