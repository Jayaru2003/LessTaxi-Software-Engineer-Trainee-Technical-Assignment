import Link from "next/link";
import {
  formatDuration,
  formatTime,
  formatTimestampDay,
} from "@/lib/dates";

export default function SessionList({
  sessions,
  timeZone,
  onPlum = false,
  canCorrect = false,
}) {
  const quiet = onPlum ? "text-lilac" : "text-muted";
  return (
    <ul className="space-y-1.5">
      {sessions.map((session) => {
        const start = formatTime(session.checkInAt, timeZone);
        return (
          <li key={session.id} className="tabular-nums">
            <div className="flex flex-wrap gap-x-3">
              <span className="mr-auto">
                {start} – <CheckOutTime session={session} timeZone={timeZone} />
              </span>
              <span className={quiet}>
                {session.checkOutAt
                  ? formatDuration(session.workedMinutes)
                  : "In progress"}
              </span>
              {canCorrect && (
                <Link
                  href={`/admin/sessions/${session.id}`}
                  aria-label={`Correct the session from ${start} on ${formatTimestampDay(session.checkInAt, timeZone)}`}
                  className="font-medium text-plum underline-offset-4 hover:underline"
                >
                  Correct
                </Link>
              )}
            </div>
            {session.correctionReason && (
              <p className={`text-sm break-words ${quiet}`}>
                Corrected by an administrator: {session.correctionReason}
              </p>
            )}
          </li>
        );
      })}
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
