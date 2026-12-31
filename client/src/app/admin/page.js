import Form from "next/form";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import SubmitButton from "@/components/SubmitButton";
import { ButtonLink, StatusBadge } from "@/components/ui";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Employees | HR & Attendance" };

export default async function AdminPage({ searchParams }) {
  const user = await requireUser("admin");
  const { search: searchParam } = await searchParams;
  // A repeated ?search= arrives as a list; treat it as no search.
  const search = typeof searchParam === "string" ? searchParam.trim() : "";
  const { employees } = await apiGet(
    `/employees?${new URLSearchParams({ search })}`,
  );

  return (
    <AppShell user={user}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Employees</h1>
        <ButtonLink href="/admin/employees/new">Add employee</ButtonLink>
      </div>

      <Form action="/admin" role="search" className="mt-6 flex flex-wrap gap-2">
        <input
          key={search}
          type="search"
          name="search"
          defaultValue={search}
          maxLength={100}
          aria-label="Search employees"
          placeholder="Name, ID or department"
          className="h-11 min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 text-base focus:outline-2 focus:outline-blue-900 sm:max-w-sm"
        />
        <SubmitButton variant="secondary">Search</SubmitButton>
        {search && (
          <ButtonLink href="/admin" variant="secondary">
            Clear
          </ButtonLink>
        )}
      </Form>

      {employees.length === 0 ? (
        <p className="mt-6 rounded-lg border border-slate-200 bg-white p-6 text-slate-600">
          {search
            ? `No employees match “${search}”.`
            : "No employees yet. Add the first one to get started."}
        </p>
      ) : (
        <>
          <p className="mt-6 mb-2 text-sm text-slate-600">
            {employees.length} {employees.length === 1 ? "employee" : "employees"}
          </p>
          <EmployeeList employees={employees} />
        </>
      )}
    </AppShell>
  );
}

function EmployeeList({ employees }) {
  return (
    <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      {employees.map((employee) => (
        <li key={employee.id}>
          <Link
            href={`/admin/employees/${employee.id}`}
            className="grid gap-x-4 gap-y-1 px-4 py-3 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-900 sm:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)_7rem] sm:items-center"
          >
            <span className="text-sm text-slate-600">{employee.employeeId}</span>
            <span className="min-w-0">
              <span className="block font-medium break-words">
                {employee.fullName}
              </span>
              <span className="block text-sm break-words text-slate-600">
                {employee.email}
              </span>
            </span>
            <span className="min-w-0 text-sm break-words">
              {employee.designation}, {employee.department}
            </span>
            <span className="sm:text-right">
              <StatusBadge isActive={employee.isActive} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
