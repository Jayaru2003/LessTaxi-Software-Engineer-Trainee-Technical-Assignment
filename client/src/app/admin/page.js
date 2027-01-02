import Form from "next/form";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import Clock from "@/components/Clock";
import LinkLabel from "@/components/LinkLabel";
import SubmitButton from "@/components/SubmitButton";
import {
  Avatar,
  ButtonLink,
  Chevron,
  EmptyState,
  inputClass,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Employees | HR & Attendance" };

const filters = [
  { status: "", label: "All", matches: () => true },
  { status: "active", label: "Active", matches: ({ isActive }) => isActive },
  {
    status: "deactivated",
    label: "Deactivated",
    matches: ({ isActive }) => !isActive,
  },
];

function listHref({ search, status }) {
  const query = new URLSearchParams({
    ...(search && { search }),
    ...(status && { status }),
  }).toString();
  return query ? `/admin?${query}` : "/admin";
}

export default async function AdminPage({ searchParams }) {
  const user = await requireUser("admin");
  const { search: searchParam, status: statusParam } = await searchParams;
  // A repeated ?search= arrives as a list; treat it as no search.
  const search = typeof searchParam === "string" ? searchParam.trim() : "";
  const filter =
    filters.find(({ status }) => status === statusParam) ?? filters[0];
  const [{ employees }, { today, timeZone, holidays }] = await Promise.all([
    apiGet(`/employees?${new URLSearchParams({ search })}`),
    apiGet("/calendar"),
  ]);
  const events = holidays.filter(({ date }) => date === today);
  const shown = employees.filter(filter.matches);

  return (
    <AppShell user={user}>
      <PageHeader
        title="Employees"
        description={
          <>
            {formatDate(today)}{" "}
            <Clock timeZone={timeZone} className="font-semibold text-ink" />
            {events.length > 0 &&
              ` ${events.map(({ name }) => name).join(", ")}`}
          </>
        }
      >
        {(employees.length > 0 || search) && (
          <ButtonLink href="/admin/employees/required-hours" variant="secondary">
            Set required hours
          </ButtonLink>
        )}
        <ButtonLink href="/admin/employees/new">Add employee</ButtonLink>
      </PageHeader>

      {employees.length === 0 && !search ? (
        <EmptyState
          title="No employees yet"
          action={
            <ButtonLink href="/admin/employees/new">Add employee</ButtonLink>
          }
        >
          Add the first one to give them a login and start recording attendance.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <Form
              action="/admin"
              role="search"
              className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-1"
            >
              <input
                key={search}
                type="search"
                name="search"
                defaultValue={search}
                maxLength={100}
                aria-label="Search employees"
                placeholder="Name, ID or department"
                className={`${inputClass} min-w-0 flex-1 border-field sm:max-w-sm`}
              />
              {filter.status && (
                <input type="hidden" name="status" value={filter.status} />
              )}
              <SubmitButton variant="secondary">Search</SubmitButton>
              {search && (
                <ButtonLink
                  href={listHref({ status: filter.status })}
                  variant="secondary"
                >
                  Clear
                </ButtonLink>
              )}
            </Form>
            <nav aria-label="Filter by status" className="flex flex-wrap gap-1">
              {filters.map(({ status, label, matches }) => (
                <Link
                  key={label}
                  href={listHref({ search, status })}
                  aria-current={status === filter.status ? "true" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors ${status === filter.status ? "bg-line text-plum" : "text-muted hover:text-ink"}`}
                >
                  <LinkLabel>
                    {label}{" "}
                    <span className="tabular-nums">
                      {employees.filter(matches).length}
                    </span>
                  </LinkLabel>
                </Link>
              ))}
            </nav>
          </div>

          <div className="mt-5">
            {shown.length === 0 ? (
              <EmptyState title="No matches">
                {search
                  ? `No ${filter.status} employees match “${search}”. Try another name, ID or department.`
                  : `There are no ${filter.status} employees.`}
              </EmptyState>
            ) : (
              <EmployeeList employees={shown} />
            )}
          </div>
        </>
      )}
    </AppShell>
  );
}

const rowGrid =
  "gap-x-6 px-4 sm:px-6 md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_5.5rem_7rem_1rem] md:items-center";

function EmployeeList({ employees }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      <div
        aria-hidden
        className={`${rowGrid} border-b border-line py-3 text-sm text-muted max-md:hidden`}
      >
        <span>Name</span>
        <span>Role</span>
        <span>ID</span>
        <span>Status</span>
      </div>
      <ul className="divide-y divide-line">
        {employees.map((employee) => (
          <li key={employee.id}>
            <Link
              href={`/admin/employees/${employee.id}`}
              className={`${rowGrid} flex flex-wrap gap-y-2 py-3.5 -outline-offset-2! hover:bg-canvas`}
            >
              <span className="flex min-w-0 items-center gap-3 max-md:w-full">
                <Avatar employee={employee} />
                <span className="min-w-0">
                  <span className="block font-semibold break-words">
                    {employee.fullName}
                  </span>
                  <span className="block text-sm break-words text-muted">
                    {employee.email}
                  </span>
                </span>
              </span>
              <span className="min-w-0 text-sm max-md:w-full max-md:pl-13">
                <span className="block break-words">{employee.designation}</span>
                <span className="block break-words text-muted">
                  {employee.department}
                </span>
              </span>
              <span className="text-sm text-muted tabular-nums max-md:pl-13">
                {employee.employeeId}
              </span>
              <StatusBadge isActive={employee.isActive} />
              <span className="text-field max-md:hidden">
                <Chevron direction="right" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
