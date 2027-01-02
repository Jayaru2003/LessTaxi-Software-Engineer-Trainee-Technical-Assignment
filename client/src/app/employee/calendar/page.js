import AppShell from "@/components/AppShell";
import CalendarMonth from "@/components/CalendarMonth";
import { PageHeader } from "@/components/ui";
import { readPeriod } from "@/lib/period";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Calendar | HR & Attendance" };

export default async function EmployeeCalendarPage({ searchParams }) {
  const user = await requireUser("employee");
  const month = readPeriod({ month: (await searchParams).month })?.value;
  const calendar = await apiGet(`/calendar${month ? `?month=${month}` : ""}`);

  return (
    <AppShell user={user}>
      <PageHeader
        title="Calendar"
        description="Sri Lankan holidays and festivals, and your time off."
      />
      <CalendarMonth calendar={calendar} path="/employee/calendar" />
    </AppShell>
  );
}
