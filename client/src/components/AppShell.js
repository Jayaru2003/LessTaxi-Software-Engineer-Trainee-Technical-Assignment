import Link from "next/link";
import LogoutButton from "./LogoutButton";

// Header and page width shared by every logged-in page.
export default function AppShell({ user, children }) {
  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="font-semibold text-blue-900">
            HR &amp; Attendance
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/change-password"
              className="text-sm text-slate-700 underline-offset-4 hover:underline"
            >
              Change password
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <p className="mb-1 text-sm text-slate-600">
          {user.fullName} ({user.role === "admin" ? "Administrator" : "Employee"})
        </p>
        {children}
      </main>
    </>
  );
}
