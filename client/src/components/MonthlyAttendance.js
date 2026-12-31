import DayRibbon, { RibbonHours } from "@/components/DayRibbon";
import SessionList from "@/components/SessionList";
import { ButtonLink, Chevron, EmptyState } from "@/components/ui";
import {
  formatDate,
  formatDuration,
  formatMonth,
  shiftMonth,
} from "@/lib/dates";

const dayGrid =
  "grid gap-x-8 gap-y-3 px-4 sm:px-6 lg:grid-cols-[6.5rem_minmax(0,1fr)_18rem_5rem]";

// One month of attendance by day, with totals and links to nearby months.
// `hrefForMonth` returns the address of this page for another month.
// With `canCorrect`, for administrators, every session links to its correction page.
export default function MonthlyAttendance({
  title,
  attendance,
  hrefForMonth,
  canCorrect = false,
}) {
  const { month, currentMonth, timeZone, days, workedMinutes } = attendance;
  const hasOpenSession = days.some((day) =>
    day.sessions.some((session) => !session.checkOutAt),
  );
  // A day with only a session in progress has no hours to average yet.
  const finishedDays = days.filter((day) =>
    day.sessions.some((session) => session.checkOutAt),
  ).length;

  return (
    <section aria-labelledby="month-heading">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h2
          id="month-heading"
          className="min-w-0 font-display text-2xl font-semibold break-words"
        >
          {title}, {formatMonth(month)}
        </h2>
        <nav aria-label="Month" className="flex flex-wrap gap-2">
          <ButtonLink
            href={hrefForMonth(shiftMonth(month, -1))}
            variant="secondary"
            scroll={false}
          >
            <span className="flex items-center gap-1.5">
              <Chevron direction="left" />
              Previous month
            </span>
          </ButtonLink>
          {month < currentMonth && (
            <ButtonLink
              href={hrefForMonth(shiftMonth(month, 1))}
              variant="secondary"
              scroll={false}
            >
              <span className="flex items-center gap-1.5">
                Next month
                <Chevron direction="right" />
              </span>
            </ButtonLink>
          )}
        </nav>
      </div>

      {days.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Nothing recorded">
            There are no check-ins in {formatMonth(month)}.
          </EmptyState>
        </div>
      ) : (
        <>
          <dl className="mt-5 flex flex-wrap gap-x-12 gap-y-4">
            <Figure label="Total worked" value={formatDuration(workedMinutes)} />
            <Figure label="Days attended" value={days.length} />
            {finishedDays > 0 && (
              <Figure
                label="Average per day"
                value={formatDuration(Math.round(workedMinutes / finishedDays))}
              />
            )}
          </dl>
          {hasOpenSession && (
            <p className="mt-3 text-sm text-muted">
              A session in progress is counted after check-out.
            </p>
          )}

          <div className="mt-6 overflow-hidden rounded-xl border border-line bg-white">
            <div
              aria-hidden
              className={`${dayGrid} border-b border-line py-3 text-sm text-muted max-lg:hidden`}
            >
              <span>Day</span>
              <RibbonHours className="self-center" />
              <span>Sessions</span>
              <span className="text-right">Total</span>
            </div>
            <ul className="divide-y divide-line">
              {days.map((day) => (
                <li
                  key={day.date}
                  className={`${dayGrid} py-4 max-lg:grid-cols-[minmax(0,1fr)_auto]`}
                >
                  <span className="font-semibold">{formatDate(day.date)}</span>
                  <div className="max-lg:order-last max-lg:col-span-2 lg:pt-1.5">
                    <DayRibbon
                      date={day.date}
                      sessions={day.sessions}
                      timeZone={timeZone}
                    />
                  </div>
                  <div className="max-lg:order-last max-lg:col-span-2">
                    <SessionList
                      sessions={day.sessions}
                      timeZone={timeZone}
                      canCorrect={canCorrect}
                    />
                  </div>
                  <span className="text-right font-semibold tabular-nums">
                    <span className="sr-only">Total </span>
                    {formatDuration(day.workedMinutes)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}

function Figure({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-display text-2xl font-semibold tabular-nums">
        {value}
      </dd>
    </div>
  );
}
