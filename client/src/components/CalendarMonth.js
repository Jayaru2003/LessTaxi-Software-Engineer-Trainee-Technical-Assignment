import { ButtonLink, Chevron } from "@/components/ui";
import { formatDate, formatMonth } from "@/lib/dates";
import { shiftPeriod } from "@/lib/period";
import RemoveHoliday from "./RemoveHoliday";

const weekdays = [
  ["Mon", "Monday"],
  ["Tue", "Tuesday"],
  ["Wed", "Wednesday"],
  ["Thu", "Thursday"],
  ["Fri", "Friday"],
  ["Sat", "Saturday"],
  ["Sun", "Sunday"],
];

const MAX_ENTRIES = 3;

const colors = {
  holiday: "bg-marigold text-plum-deep",
  festival: "bg-lilac text-plum-deep",
  approved: "bg-green-200 text-green-900",
  pending: "border border-dashed border-field bg-white text-ink",
};

const kindLabels = {
  holiday: "Holiday",
  festival: "Festival, working day",
  approved: "Approved leave",
  pending: "Leave waiting for a decision",
};

// The weeks of a month from Monday to Sunday. Days outside the month are null.
function weeksOf(month) {
  const [year, number] = month.split("-").map(Number);
  const offset = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((offset + length) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const day = week * 7 + weekday - offset + 1;
      return day < 1 || day > length
        ? null
        : `${month}-${String(day).padStart(2, "0")}`;
    }),
  );
}

// A month with its holidays, festivals and leave, followed by the same as a list.
// With `canEdit`, for administrators, holidays can be removed and leave has names.
// `children` is shown under the list.
export default function CalendarMonth({
  calendar,
  path,
  canEdit = false,
  children,
}) {
  const { month, today, holidays, leave, hasHolidayList } = calendar;
  const hrefFor = (target) => `${path}?month=${target}`;
  const leaveName = (request) =>
    canEdit ? request.employeeName : request.kind === "off" ? "Day off" : "Leave";

  const entriesOn = (date) => [
    ...holidays
      .filter((holiday) => holiday.date === date)
      .map(({ name, kind }) => ({ key: name, name, type: kind })),
    ...leave
      .filter(({ startDate, endDate }) => startDate <= date && date <= endDate)
      .map((request) => ({
        key: request.id,
        name: leaveName(request),
        type: request.status,
      })),
  ];

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section aria-labelledby="month-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 id="month-heading" className="font-display text-2xl font-semibold">
            {formatMonth(month)}
          </h2>
          <nav aria-label="Other months" className="flex flex-wrap gap-2">
            <ButtonLink
              href={hrefFor(shiftPeriod("month", month, -1))}
              variant="secondary"
              scroll={false}
              aria-label="Previous month"
            >
              <Chevron direction="left" />
            </ButtonLink>
            <ButtonLink
              href={hrefFor(today.slice(0, 7))}
              variant="secondary"
              scroll={false}
            >
              This month
            </ButtonLink>
            <ButtonLink
              href={hrefFor(shiftPeriod("month", month, 1))}
              variant="secondary"
              scroll={false}
              aria-label="Next month"
            >
              <Chevron direction="right" />
            </ButtonLink>
          </nav>
        </div>

        <div className="overflow-hidden rounded-xl border border-line bg-white">
          <table className="w-full table-fixed">
            <thead>
              <tr className="border-b border-line text-sm text-muted">
                {weekdays.map(([short, long]) => (
                  <th key={short} scope="col" className="py-2 font-normal">
                    <abbr title={long} className="no-underline">
                      {short}
                    </abbr>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {weeksOf(month).map((week, index) => (
                <tr key={index} className="divide-x divide-line">
                  {week.map((date, weekday) => (
                    <Day
                      key={date ?? `empty-${weekday}`}
                      date={date}
                      isToday={date === today}
                      isWeekend={weekday > 4}
                      entries={date ? entriesOn(date) : []}
                    />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted">
          {Object.entries(kindLabels).map(([type, label]) => (
            <li key={type} className="flex items-center gap-2">
              <span aria-hidden className={`size-3 rounded-sm ${colors[type]}`} />
              {label}
            </li>
          ))}
        </ul>
        <p className="mt-3 max-w-prose text-sm text-muted">
          Weekends and holidays are days off: work on them counts as overtime, and
          staying away does not count as leave.
        </p>
      </section>

      <div className="space-y-8">
        <section aria-labelledby="list-heading">
          <h2 id="list-heading" className="font-display text-xl font-semibold">
            Holidays and festivals
          </h2>
          {holidays.length === 0 ? (
            <p className="mt-3 text-muted">None this month.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-white">
              {holidays.map(({ date, name, kind }) => (
                <li
                  key={`${date} ${name}`}
                  className="flex items-start justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold break-words">{name}</p>
                    <p className="text-sm text-muted">
                      {formatDate(date)}
                      {kind === "festival" && ", working day"}
                    </p>
                  </div>
                  {canEdit && <RemoveHoliday date={date} name={name} />}
                </li>
              ))}
            </ul>
          )}
          {!hasHolidayList && (
            <p className="mt-3 text-sm text-muted">
              The Sri Lankan holidays of {month.slice(0, 4)} are not in the app yet.
              {canEdit && " Add them below once they are published."}
            </p>
          )}
        </section>

        {leave.length > 0 && (
          <section aria-labelledby="leave-heading">
            <h2 id="leave-heading" className="font-display text-xl font-semibold">
              Time off
            </h2>
            <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-white">
              {leave.map((request) => (
                <li key={request.id} className="px-4 py-3">
                  <p className="font-semibold break-words">{leaveName(request)}</p>
                  <p className="text-sm text-muted">
                    {formatDate(request.startDate)}
                    {request.endDate !== request.startDate &&
                      ` to ${formatDate(request.endDate)}`}
                    , {request.status === "approved" ? "approved" : "waiting"}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
        {children}
      </div>
    </div>
  );
}

// On small screens the entries are coloured bars; the lists below have the names.
function Day({ date, isToday, isWeekend, entries }) {
  const hidden = entries.length - MAX_ENTRIES;
  return (
    <td
      className={`h-16 p-1 align-top sm:h-24 sm:p-1.5 ${isWeekend || !date ? "bg-canvas" : ""}`}
    >
      {date && (
        <>
          <span
            aria-current={isToday ? "date" : undefined}
            className={`inline-flex size-7 items-center justify-center rounded-full text-sm tabular-nums ${isToday ? "bg-plum font-semibold text-white" : isWeekend ? "text-muted" : ""}`}
          >
            {Number(date.slice(8))}
          </span>
          <ul className="mt-1 space-y-1">
            {entries.slice(0, MAX_ENTRIES).map(({ key, name, type }) => (
              <li
                key={key}
                title={name}
                className={`rounded-sm text-xs max-sm:h-1.5 sm:px-1.5 sm:py-0.5 ${colors[type]}`}
              >
                <span className="line-clamp-2 break-words max-sm:sr-only">
                  {name}
                  <span className="sr-only">, {kindLabels[type]}</span>
                </span>
              </li>
            ))}
          </ul>
          {hidden > 0 && (
            <p className="mt-1 text-xs text-muted">
              +{hidden}
              <span className="max-sm:sr-only"> more</span>
            </p>
          )}
        </>
      )}
    </td>
  );
}
