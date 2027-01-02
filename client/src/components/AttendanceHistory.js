import Form from "next/form";
import Link from "next/link";
import DayRibbon, { RibbonHours } from "@/components/DayRibbon";
import LinkLabel from "@/components/LinkLabel";
import SessionList from "@/components/SessionList";
import SubmitButton from "@/components/SubmitButton";
import { ButtonLink, Chevron, EmptyState, inputClass } from "@/components/ui";
import { formatDate, formatDuration, formatMonth } from "@/lib/dates";
import { formatPeriod, periodOf, shiftPeriod } from "@/lib/period";

const dayGrid =
  "grid gap-x-8 gap-y-3 px-4 sm:px-6 lg:grid-cols-[6.5rem_minmax(0,1fr)_18rem_5rem]";

const filters = [
  { period: "day", label: "Daily" },
  { period: "month", label: "Monthly" },
  { period: "year", label: "Yearly" },
];

// A day, month or year of attendance, with totals and a filter to choose another.
// `path` is the address of this page and `params` what it needs besides the period.
// With `canCorrect`, for administrators, every session links to its correction page.
export default function AttendanceHistory({
  title,
  attendance,
  path,
  params = {},
  canCorrect = false,
}) {
  const {
    period,
    value,
    today,
    timeZone,
    days,
    workedMinutes,
    overtimeMinutes,
    missingMinutes,
    absences,
    approvedLeaveDays,
    unapprovedLeaveDays,
  } = attendance;
  const hrefFor = (targetPeriod, target) =>
    `${path}?${new URLSearchParams({ ...params, [targetPeriod]: target })}`;
  const hasUnfinishedDay = days.some((day) => day.balanceMinutes === null);
  // A day with only a session in progress has no hours to average yet.
  const finishedDays = days.filter((day) =>
    day.sessions.some((session) => session.checkOutAt),
  ).length;

  return (
    <section aria-labelledby="history-heading">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h2
          id="history-heading"
          className="min-w-0 font-display text-2xl font-semibold break-words"
        >
          {title}, {formatPeriod(period, value)}
        </h2>
        <nav aria-label={`Nearby ${period}s`} className="flex flex-wrap gap-2">
          <ButtonLink
            href={hrefFor(period, shiftPeriod(period, value, -1))}
            variant="secondary"
            scroll={false}
          >
            <span className="flex items-center gap-1.5">
              <Chevron direction="left" />
              Previous {period}
            </span>
          </ButtonLink>
          {value < periodOf(period, today) && (
            <ButtonLink
              href={hrefFor(period, shiftPeriod(period, value, 1))}
              variant="secondary"
              scroll={false}
            >
              <span className="flex items-center gap-1.5">
                Next {period}
                <Chevron direction="right" />
              </span>
            </ButtonLink>
          )}
        </nav>
      </div>

      <PeriodFilter
        attendance={attendance}
        path={path}
        params={params}
        hrefFor={hrefFor}
      />

      {days.length === 0 && absences.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Nothing recorded">
            There are no check-ins {period === "day" ? "on" : "in"}{" "}
            {formatPeriod(period, value)}.
          </EmptyState>
        </div>
      ) : (
        <>
          <dl className="mt-5 grid grid-cols-2 gap-x-12 gap-y-4 sm:flex sm:flex-wrap">
            <Figure label="Total worked" value={formatDuration(workedMinutes)} />
            {period !== "day" && (
              <Figure label="Days attended" value={days.length} />
            )}
            {period !== "day" && finishedDays > 0 && (
              <Figure
                label="Average per day"
                value={formatDuration(Math.round(workedMinutes / finishedDays))}
              />
            )}
            <Figure label="Overtime" value={formatDuration(overtimeMinutes)} />
            <Figure
              label="Missing hours"
              value={formatDuration(missingMinutes)}
            />
            <Figure label="Approved leave" value={formatDays(approvedLeaveDays)} />
            <Figure
              label="Unapproved leave"
              value={formatDays(unapprovedLeaveDays)}
            />
          </dl>
          <p className="mt-3 max-w-prose text-sm text-muted">
            Overtime and missing hours compare each attended day with its
            required hours. All work on weekends and holidays is overtime.
            Unapproved leave is a past weekday, other than a holiday, without a
            check-in or approved leave.
            {hasUnfinishedDay &&
              " Missing hours for today are counted once the day is over, and days with a session in progress are not compared yet."}
          </p>

          {period === "year" ? (
            <MonthTotals days={days} absences={absences} hrefFor={hrefFor} />
          ) : (
            <DayList
              days={days}
              absences={absences}
              timeZone={timeZone}
              canCorrect={canCorrect}
            />
          )}
        </>
      )}
    </section>
  );
}

// Switches between days, months and years, and jumps to any one of them.
function PeriodFilter({ attendance, path, params, hrefFor }) {
  const { period, value, today, days } = attendance;
  // Switching stays close to what is shown: today if it is included, otherwise
  // the latest attended day.
  const anchor = today.startsWith(value)
    ? today
    : (days[0]?.date ?? `${value}-01-01`.slice(0, 10));
  const current = periodOf(period, today);
  const input = {
    day: { type: "date", label: "Date" },
    // Some browsers show a plain text box for months.
    month: {
      type: "month",
      label: "Month",
      placeholder: "YYYY-MM",
      pattern: "20[0-9]{2}-(0[1-9]|1[0-2])",
    },
    year: { type: "number", label: "Year" },
  }[period];
  const { label, ...inputProps } = input;

  return (
    <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <nav
        aria-label="Show attendance by"
        className="flex gap-1 rounded-lg bg-track p-1 max-sm:w-full"
      >
        {filters.map((filter) => {
          const isCurrent = filter.period === period;
          return (
            <Link
              key={filter.period}
              href={hrefFor(filter.period, periodOf(filter.period, anchor))}
              scroll={false}
              aria-current={isCurrent ? "true" : undefined}
              className={`inline-flex min-h-11 items-center justify-center rounded-md px-4 text-sm font-semibold transition-colors max-sm:flex-1 ${isCurrent ? "bg-white text-plum" : "text-muted hover:text-ink"}`}
            >
              <LinkLabel>{filter.label}</LinkLabel>
            </Link>
          );
        })}
      </nav>
      <Form
        // A new key shows the new value after moving to another period.
        key={`${period} ${value}`}
        action={path}
        scroll={false}
        className="flex items-end gap-2 max-sm:w-full"
      >
        {Object.entries(params).map(([name, param]) => (
          <input key={name} type="hidden" name={name} value={param} />
        ))}
        <div className="min-w-0 flex-1">
          <label htmlFor="period" className="block text-sm font-semibold">
            {label}
          </label>
          <input
            id="period"
            name={period}
            required
            defaultValue={value}
            min={periodOf(period, "2000-01-01")}
            max={current}
            className={`${inputClass} mt-1.5 border-field`}
            {...inputProps}
          />
        </div>
        <SubmitButton>Show</SubmitButton>
      </Form>
    </div>
  );
}

function formatDays(count) {
  return `${count} ${count === 1 ? "day" : "days"}`;
}

// Every attended day with its sessions, and the working days without any.
function DayList({ days, absences, timeZone, canCorrect }) {
  const rows = [...days, ...absences].sort((a, b) => (a.date < b.date ? 1 : -1));
  return (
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
        {rows.map((day) =>
          day.sessions ? (
            <li
              key={day.date}
              className={`${dayGrid} py-4 max-lg:grid-cols-[minmax(0,1fr)_auto]`}
            >
              <span>
                <span className="font-semibold">{formatDate(day.date)}</span>
                {day.dayOff && (
                  <span className="block text-sm text-muted">{day.dayOff}</span>
                )}
              </span>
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
              <div className="text-right tabular-nums">
                <p className="font-semibold">
                  <span className="sr-only">Total </span>
                  {formatDuration(day.workedMinutes)}
                </p>
                <Balance minutes={day.balanceMinutes} />
              </div>
            </li>
          ) : (
            <AbsenceRow key={day.date} absence={day} />
          ),
        )}
      </ul>
    </div>
  );
}

const requestNotes = {
  pending: "The request is waiting for a decision.",
  declined: "The request was declined.",
};

function AbsenceRow({ absence }) {
  const { date, isApproved, requestStatus } = absence;
  return (
    <li className="flex flex-wrap items-baseline gap-x-8 gap-y-1 px-4 py-4 sm:px-6">
      <span className="font-semibold lg:w-[6.5rem]">{formatDate(date)}</span>
      <span
        className={`font-medium ${isApproved ? "text-green-800" : "text-red-700"}`}
      >
        {isApproved ? "Approved leave" : "Unapproved leave"}
      </span>
      {!isApproved && (
        <span className="text-sm text-muted">
          {requestNotes[requestStatus] ?? "No leave was requested."}
        </span>
      )}
    </li>
  );
}

// A whole year has too many days to list, so each month is one row.
function MonthTotals({ days, absences, hrefFor }) {
  const monthOf = (day) => periodOf("month", day.date);
  const daysByMonth = Map.groupBy(days, monthOf);
  const absencesByMonth = Map.groupBy(absences, monthOf);
  const months = [...new Set([...days, ...absences].map(monthOf))]
    .sort()
    .reverse()
    .map((month) => ({
      month,
      monthDays: daysByMonth.get(month) ?? [],
      unapprovedDays: (absencesByMonth.get(month) ?? []).filter(
        ({ isApproved }) => !isApproved,
      ).length,
    }));
  const sum = (monthDays, minutesOf) =>
    monthDays.reduce((total, day) => total + minutesOf(day), 0);
  const cell = "px-1.5 py-4 text-right sm:px-6";

  return (
    <div className="mt-6 overflow-x-auto rounded-xl border border-line bg-white">
      <table className="w-full text-sm tabular-nums sm:text-base">
        <thead className="border-b border-line text-sm text-muted">
          <tr className="*:py-3 *:font-normal">
            <th scope="col" className="px-3 text-left sm:px-6">
              Month
            </th>
            <th scope="col" className="px-6 text-right max-sm:hidden">
              Days attended
            </th>
            <th scope="col" className="px-1.5 text-right sm:px-6">
              <span className="max-sm:hidden">Unapproved leave</span>
              <span className="sm:hidden">Unappr.</span>
            </th>
            <th scope="col" className="px-1.5 text-right sm:px-6">
              Overtime
            </th>
            <th scope="col" className="px-1.5 text-right sm:px-6">
              Missing
            </th>
            <th scope="col" className="px-3 text-right sm:px-6">
              Total
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {months.map(({ month, monthDays, unapprovedDays }) => (
            <tr key={month} className="whitespace-nowrap">
              <th scope="row" className="px-3 text-left font-semibold sm:px-6">
                <Link
                  href={hrefFor("month", month)}
                  scroll={false}
                  className="inline-flex min-h-11 items-center text-plum underline-offset-4 hover:underline"
                >
                  <LinkLabel>{formatMonth(month).split(" ")[0]}</LinkLabel>
                </Link>
              </th>
              <td className={`${cell} max-sm:hidden`}>{monthDays.length}</td>
              <td className={cell}>{unapprovedDays}</td>
              <td className={cell}>
                {formatDuration(
                  sum(monthDays, (day) => Math.max(day.balanceMinutes ?? 0, 0)),
                )}
              </td>
              <td className={cell}>
                {formatDuration(
                  sum(monthDays, (day) => Math.max(-(day.balanceMinutes ?? 0), 0)),
                )}
              </td>
              <td className="px-3 py-4 text-right font-semibold sm:px-6">
                {formatDuration(sum(monthDays, (day) => day.workedMinutes))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Overtime or missing time of one day. Nothing when exact or not known yet.
function Balance({ minutes }) {
  if (!minutes) return null;
  const isOvertime = minutes > 0;
  return (
    <p className={`text-sm ${isOvertime ? "text-green-800" : "text-red-700"}`}>
      <span className="sr-only">{isOvertime ? "Overtime" : "Missing"} </span>
      <span aria-hidden>{isOvertime ? "+" : "−"}</span>
      {formatDuration(Math.abs(minutes))}
    </p>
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
