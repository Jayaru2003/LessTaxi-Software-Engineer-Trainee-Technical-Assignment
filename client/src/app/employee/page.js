import AppShell from "@/components/AppShell";
import AttendanceButton from "@/components/AttendanceButton";
import MonthlyAttendance from "@/components/MonthlyAttendance";
import SessionList from "@/components/SessionList";
import {
  formatDate,
  formatDuration,
  formatTime,
  formatTimestampDay,
  isMonth,
} from "@/lib/dates";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "My attendance | HR & Attendance" };

export default async function EmployeePage({ searchParams }) {
  const user = await requireUser("employee");
  const { month: monthParam } = await searchParams;
  const today = await apiGet("/attendance/today");
  const currentMonth = today.date.slice(0, 7);
  // Anything that is not a past month falls back to the current one.
  const month =
    isMonth(monthParam) && monthParam < currentMonth ? monthParam : currentMonth;
  const history = await apiGet(`/attendance/history?month=${month}`);

  return (
    <AppShell user={user}>
      <h1 className="text-2xl font-semibold">My attendance</h1>
      <Today today={today} />
      <MonthlyAttendance
        title="History"
        attendance={history}
        hrefForMonth={(target) => `/employee?month=${target}`}
      />
    </AppShell>
  );
}

function Today({ today }) {
  const { date, timeZone, openSession, sessions, workedMinutes } = today;
  return (
    <section
      aria-labelledby="today-heading"
      className="mt-6 space-y-4 rounded-lg border border-slate-200 bg-white p-6"
    >
      <div>
        <h2 id="today-heading" className="text-lg font-semibold">
          Today, {formatDate(date)}
        </h2>
        <p className="mt-1 text-slate-600">
          {openSession
            ? `Checked in since ${formatTime(openSession.checkInAt, timeZone)}${
                openSession.workDate === date
                  ? ""
                  : ` on ${formatTimestampDay(openSession.checkInAt, timeZone)}`
              }.`
            : "You are not checked in."}
        </p>
      </div>

      <AttendanceButton isCheckedIn={openSession !== null} />

      {sessions.length > 0 && (
        <div className="border-t border-slate-200 pt-4">
          <SessionList sessions={sessions} timeZone={timeZone} />
          <p className="mt-3 flex justify-between gap-4 font-medium tabular-nums">
            <span>Completed today</span>
            <span>{formatDuration(workedMinutes)}</span>
          </p>
        </div>
      )}
    </section>
  );
}
