"use client";

import { formatDuration } from "@/lib/dates";
import { useNow } from "@/lib/useNow";

// Time since a timestamp, counting up while the page is open.
export default function Elapsed({ since }) {
  const now = useNow();
  if (now === null) return "–";
  const minutes = Math.floor((now - new Date(since).getTime()) / 60_000);
  return formatDuration(Math.max(minutes, 0));
}
