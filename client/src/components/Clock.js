"use client";

import { formatClock } from "@/lib/dates";
import { useNow } from "@/lib/useNow";

// The current time in the business timezone, ticking every second.
// Hidden from screen readers only until the browser has set the time.
export default function Clock({ timeZone, className = "" }) {
  const now = useNow(1000);
  return (
    <time
      aria-hidden={now === null}
      dateTime={now === null ? undefined : new Date(now).toISOString()}
      className={`tabular-nums ${className}`}
    >
      {now === null ? "--:--:--" : formatClock(now, timeZone)}
    </time>
  );
}
