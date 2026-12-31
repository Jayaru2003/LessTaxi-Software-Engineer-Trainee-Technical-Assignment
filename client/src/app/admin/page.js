import AppShell from "@/components/AppShell";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Employees | HR & Attendance" };

// Placeholder until step 3 of PLAN.md.
export default async function AdminPage() {
  const user = await requireUser("admin");
  return (
    <AppShell user={user}>
      <h1 className="text-2xl font-semibold">Employees</h1>
      <p className="mt-2 text-slate-600">Employee management is coming next.</p>
    </AppShell>
  );
}
