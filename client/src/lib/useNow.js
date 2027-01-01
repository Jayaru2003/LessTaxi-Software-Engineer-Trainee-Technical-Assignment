import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

function subscribe(onChange) {
  const timer = setInterval(onChange, 1000);
  return () => clearInterval(timer);
}

// The current time, rounded down to `step` milliseconds and kept up to date. It is
// null in the HTML from the server, whose clock would not match the browser's.
export function useNow(step = MINUTE) {
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / step) * step,
    () => null,
  );
}
