import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import SessionForm from "@/components/SessionForm";
import { PageHeader } from "@/components/ui";
import { reportPath } from "@/lib/routes";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Add missing session | HR & Attendance" };

export default async function NewSessionPage({ searchParams }) {
  const user = await requireUser("admin");
  const { employee: employeeId } = await searchParams;
  if (typeof employeeId !== "string" || !employeeId) redirect("/admin/reports");
  const { employee } = await apiGet(
    `/employees/${encodeURIComponent(employeeId)}`,
  );
  const backHref = reportPath(employee.id);

  return (
    <AppShell user={user}>
      <PageHeader
        title="Add missing session"
        description={`${employee.fullName}, ${employee.employeeId}`}
        back={{ href: backHref, label: "Attendance report" }}
      />
      <div className="max-w-3xl">
        <SessionForm employee={employee} backHref={backHref} />
      </div>
    </AppShell>
  );
}
