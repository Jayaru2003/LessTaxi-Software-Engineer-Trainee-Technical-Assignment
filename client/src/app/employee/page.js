import AppShell from "@/components/AppShell";
import AttendanceButton from "@/components/AttendanceButton";
import DayRibbon, { RibbonHours } from "@/components/DayRibbon";
import Elapsed from "@/components/Elapsed";
import MonthlyAttendance from "@/components/MonthlyAttendance";
import SessionList from "@/components/SessionList";
import { Avatar } from "@/components/ui";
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
    <AppShell user={user} hero={<Today today={today} user={user} />}>
      <MonthlyAttendance
        title="History"
        attendance={history}
        hrefForMonth={(target) => `/employee?month=${target}`}
      />
    </AppShell>
  );
}

function Today({ today, user }) {
  const {
    date,
    timeZone,
    openSession,
    sessions,
    workedMinutes,
    requiredMinutes,
  } = today;
  // A session left open on an earlier day is not in today's list.
  const startedEarlier = openSession !== null && openSession.workDate !== date;
  const ribbonSessions = startedEarlier ? [openSession, ...sessions] : sessions;

  return (
    <>
      <h1 className="sr-only">My attendance</h1>
      <section aria-labelledby="today-heading">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div className="flex min-w-0 items-center gap-4 sm:gap-6">
            <Avatar
              employee={user}
              className="size-16 text-xl sm:size-24 sm:text-3xl"
            />
            <div className="min-w-0">
              <h2 id="today-heading" className="text-lilac">
                Today, {formatDate(date)}
              </h2>
              <p
                role="status"
                className="mt-1 font-display text-3xl leading-tight font-semibold text-balance sm:text-5xl"
              >
                {openSession
                  ? `Checked in since ${formatTime(openSession.checkInAt, timeZone)}${
                      startedEarlier
                        ? ` on ${formatTimestampDay(openSession.checkInAt, timeZone)}`
                        : ""
                    }`
                  : "You are not checked in"}
              </p>
            </div>
          </div>
          <AttendanceButton isCheckedIn={openSession !== null} />
        </div>

        <div className="mt-10">
          <DayRibbon
            date={date}
            sessions={ribbonSessions}
            timeZone={timeZone}
            onPlum
            showNow
          />
          <RibbonHours className="mt-3 text-lilac" />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-x-12 gap-y-6 sm:grid-cols-[auto_auto_minmax(0,1fr)]">
          <Figure label="Completed today">
            {formatDuration(workedMinutes)}{" "}
            <span className="text-base font-medium whitespace-nowrap text-lilac">
              of {formatDuration(requiredMinutes)}
            </span>
          </Figure>
          {openSession && (
            <Figure label="This session">
              <Elapsed since={openSession.checkInAt} />
            </Figure>
          )}
          {sessions.length > 0 && (
            <div className="col-span-2 w-full sm:col-span-1 sm:col-start-3 sm:max-w-xs sm:justify-self-end">
              <h3 className="mb-1.5 text-sm text-lilac">Sessions</h3>
              <SessionList sessions={sessions} timeZone={timeZone} onPlum />
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function Figure({ label, children }) {
  return (
    <div>
      <p className="text-sm text-lilac">{label}</p>
      <p className="font-display text-2xl font-semibold tabular-nums">
        {children}
      </p>
    </div>
  );
}
