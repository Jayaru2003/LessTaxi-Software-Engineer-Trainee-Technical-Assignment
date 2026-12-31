import {
  formatDuration,
  formatTime,
  formatTimestampDay,
} from "@/lib/dates";

export default function SessionList({ sessions, timeZone, onPlum = false }) {
  return (
    <ul className="space-y-1">
      {sessions.map((session) => (
        <li
          key={session.id}
          className="flex flex-wrap justify-between gap-x-4 tabular-nums"
        >
          <span>
            {formatTime(session.checkInAt, timeZone)} –{" "}
            <CheckOutTime session={session} timeZone={timeZone} />
          </span>
          <span className={onPlum ? "text-lilac" : "text-muted"}>
            {session.checkOutAt
              ? formatDuration(session.workedMinutes)
              : "In progress"}
          </span>
        </li>
      ))}
    </ul>
  );
}

// Adds the day when the session ended on a later one.
function CheckOutTime({ session, timeZone }) {
  if (!session.checkOutAt) return "now";
  const day = formatTimestampDay(session.checkOutAt, timeZone);
  const endedLater = day !== formatTimestampDay(session.checkInAt, timeZone);
  return `${formatTime(session.checkOutAt, timeZone)}${endedLater ? ` (${day})` : ""}`;
}
