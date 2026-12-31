import AppShell from "@/components/AppShell";
import AttendanceButton from "@/components/AttendanceButton";
import SessionList from "@/components/SessionList";
import { ButtonLink } from "@/components/ui";
import {
  formatDate,
  formatDuration,
  formatMonth,
  formatTime,
  formatTimestampDay,
  isMonth,
  shiftMonth,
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
      <History history={history} currentMonth={currentMonth} />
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

function History({ history, currentMonth }) {
  const { month, timeZone, days, workedMinutes } = history;
  const nextMonth = shiftMonth(month, 1);
  return (
    <section aria-labelledby="history-heading" className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="history-heading" className="text-lg font-semibold">
          History for {formatMonth(month)}
        </h2>
        <nav aria-label="History month" className="flex flex-wrap gap-2">
          <ButtonLink
            href={`/employee?month=${shiftMonth(month, -1)}`}
            variant="secondary"
            scroll={false}
          >
            Previous month
          </ButtonLink>
          {month < currentMonth && (
            <ButtonLink
              href={`/employee?month=${nextMonth}`}
              variant="secondary"
              scroll={false}
            >
              Next month
            </ButtonLink>
          )}
        </nav>
      </div>

      {days.length === 0 ? (
        <p className="mt-4 rounded-lg border border-slate-200 bg-white p-6 text-slate-600">
          No attendance recorded in {formatMonth(month)}.
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm text-slate-600">
            {formatDuration(workedMinutes)} over {days.length}{" "}
            {days.length === 1 ? "day" : "days"}
          </p>
          <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {days.map((day) => (
              <li
                key={day.date}
                className="grid gap-x-6 gap-y-2 px-4 py-3 sm:grid-cols-[8rem_minmax(0,1fr)_6rem]"
              >
                <span className="font-medium">{formatDate(day.date)}</span>
                <SessionList sessions={day.sessions} timeZone={timeZone} />
                <span className="font-medium tabular-nums sm:text-right">
                  <span className="sm:sr-only">Total </span>
                  {formatDuration(day.workedMinutes)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
