"use client";

import { percentOfDay } from "@/lib/dates";
import { useNow } from "@/lib/useNow";

const hours = [0, 6, 12, 18, 24];

// One calendar day from midnight to midnight, with a bar for each session.
// Decoration for sighted users: the same times are always listed as text nearby.
export default function DayRibbon({
  date,
  sessions,
  timeZone,
  onPlum = false,
  showNow = false,
}) {
  const now = useNow();
  return (
    <div
      aria-hidden
      className={`relative ${onPlum ? "h-8 rounded-lg bg-plum-deep" : "h-3 rounded-full bg-track"}`}
    >
      {hours.slice(1, -1).map((hour) => (
        <span
          key={hour}
          className={`absolute inset-y-0 w-px ${onPlum ? "bg-plum-light" : "bg-white"}`}
          style={{ left: `${(hour / 24) * 100}%` }}
        />
      ))}
      {sessions.map((session) => {
        const start = percentOfDay(session.checkInAt, date, timeZone);
        const endedAt = session.checkOutAt ?? now;
        const end =
          endedAt === null ? start : percentOfDay(endedAt, date, timeZone);
        const color = session.checkOutAt
          ? onPlum
            ? "bg-lilac"
            : "bg-plum"
          : "bg-marigold";
        return (
          <span
            key={session.id}
            className={`absolute inset-y-0 min-w-1 ${onPlum ? "rounded-md" : "rounded-full"} ${color}`}
            style={{
              left: `min(${start}%, 100% - 0.25rem)`,
              width: `${Math.max(end - start, 0)}%`,
            }}
          />
        );
      })}
      {showNow && now !== null && (
        <span
          className="absolute -inset-y-1.5 w-0.5 -translate-x-1/2 rounded-full bg-white"
          style={{ left: `${percentOfDay(now, date, timeZone)}%` }}
        />
      )}
    </div>
  );
}

// The hours below or above a ribbon of the same width.
export function RibbonHours({ className = "" }) {
  return (
    <div
      aria-hidden
      className={`relative h-4 text-xs tabular-nums ${className}`}
    >
      {hours.map((hour) => (
        <span
          key={hour}
          className={`absolute ${hour === 0 ? "" : hour === 24 ? "-translate-x-full" : "-translate-x-1/2"}`}
          style={{ left: `${(hour / 24) * 100}%` }}
        >
          {String(hour).padStart(2, "0")}:00
        </span>
      ))}
    </div>
  );
}
