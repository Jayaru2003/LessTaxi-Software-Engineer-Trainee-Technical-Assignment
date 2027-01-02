import AppShell from "@/components/AppShell";
import CalendarMonth from "@/components/CalendarMonth";
import HolidayForm from "@/components/HolidayForm";
import { PageHeader } from "@/components/ui";
import { readPeriod } from "@/lib/period";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Calendar | HR & Attendance" };

export default async function AdminCalendarPage({ searchParams }) {
  const user = await requireUser("admin");
  const month = readPeriod({ month: (await searchParams).month })?.value;
  const calendar = await apiGet(`/calendar${month ? `?month=${month}` : ""}`);

  return (
    <AppShell user={user}>
      <PageHeader
        title="Calendar"
        description="Sri Lankan holidays and festivals, and the time off of employees."
      />
      <CalendarMonth calendar={calendar} path="/admin/calendar" canEdit>
        {/* A new key moves the suggested date to the month that is shown. */}
        <HolidayForm key={calendar.month} month={calendar.month} />
      </CalendarMonth>
    </AppShell>
  );
}
