import AppShell from "@/components/AppShell";
import { requireUser } from "@/lib/session";

export const metadata = { title: "My attendance | HR & Attendance" };

// Placeholder until step 4 of PLAN.md.
export default async function EmployeePage() {
  const user = await requireUser("employee");
  return (
    <AppShell user={user}>
      <h1 className="text-2xl font-semibold">My attendance</h1>
      <p className="mt-2 text-slate-600">Check-in and check-out are coming soon.</p>
    </AppShell>
  );
}
