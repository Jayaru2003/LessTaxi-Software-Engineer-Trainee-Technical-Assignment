import AppShell from "@/components/AppShell";
import EmployeeForm from "@/components/EmployeeForm";
import { BackLink } from "@/components/ui";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Add employee | HR & Attendance" };

export default async function NewEmployeePage() {
  const user = await requireUser("admin");
  return (
    <AppShell user={user}>
      <h1 className="mb-6 text-2xl font-semibold">Add employee</h1>
      <EmployeeForm />
      <p className="mt-6">
        <BackLink href="/admin">Back to employees</BackLink>
      </p>
    </AppShell>
  );
}
