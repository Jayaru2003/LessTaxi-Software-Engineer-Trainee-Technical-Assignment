import Link from "next/link";
import LogoutButton from "./LogoutButton";

// Header and page width shared by every logged-in page.
export default function AppShell({ user, children }) {
  return (
    <>
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <p className="mb-1 text-sm break-words text-slate-600">
          {user.fullName} ({user.role === "admin" ? "Administrator" : "Employee"})
        </p>
        {children}
      </main>
    </>
  );
}

export function AppHeader({ role }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center font-semibold text-blue-900"
        >
          HR &amp; Attendance
        </Link>
        {role === "admin" && (
          <nav aria-label="Main" className="flex gap-4 sm:mr-auto sm:ml-4">
            <HeaderLink href="/admin">Employees</HeaderLink>
            <HeaderLink href="/admin/reports">Reports</HeaderLink>
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-x-4 max-sm:w-full max-sm:justify-between">
          <HeaderLink href="/change-password">Change password</HeaderLink>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}

function HeaderLink(props) {
  return (
    <Link
      className="inline-flex min-h-11 items-center text-sm text-slate-700 underline-offset-4 hover:underline"
      {...props}
    />
  );
}
