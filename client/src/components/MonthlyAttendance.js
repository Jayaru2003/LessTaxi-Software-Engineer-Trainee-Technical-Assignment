import SessionList from "@/components/SessionList";
import { ButtonLink } from "@/components/ui";
import {
  formatDate,
  formatDuration,
  formatMonth,
  shiftMonth,
} from "@/lib/dates";

// One month of attendance by day, with totals and links to nearby months.
// `hrefForMonth` returns the address of this page for another month.
export default function MonthlyAttendance({ title, attendance, hrefForMonth }) {
  const { month, currentMonth, timeZone, days, workedMinutes } = attendance;
  const hasOpenSession = days.some((day) =>
    day.sessions.some((session) => !session.checkOutAt),
  );
  return (
    <section aria-labelledby="month-heading" className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="month-heading"
          className="min-w-0 text-lg font-semibold break-words"
        >
          {title}, {formatMonth(month)}
        </h2>
        <nav aria-label="Month" className="flex flex-wrap gap-2">
          <ButtonLink
            href={hrefForMonth(shiftMonth(month, -1))}
            variant="secondary"
            scroll={false}
          >
            Previous month
          </ButtonLink>
          {month < currentMonth && (
            <ButtonLink
              href={hrefForMonth(shiftMonth(month, 1))}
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
          <p className="mt-2 text-slate-600">
            <span className="font-semibold text-slate-900 tabular-nums">
              {formatDuration(workedMinutes)}
            </span>{" "}
            over {days.length} {days.length === 1 ? "day" : "days"}
            {hasOpenSession && ", not counting the session in progress"}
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
