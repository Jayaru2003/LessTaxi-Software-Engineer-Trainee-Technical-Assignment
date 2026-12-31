"use client";

import { useLinkStatus } from "next/link";

// Pulses while the page behind the surrounding link loads.
export default function LinkLabel({ children }) {
  const { pending } = useLinkStatus();
  return (
    <span className={pending ? "animate-pulse motion-reduce:opacity-50" : ""}>
      {children}
    </span>
  );
}
