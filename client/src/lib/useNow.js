import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

function subscribe(onChange) {
  const timer = setInterval(onChange, 1000);
  return () => clearInterval(timer);
}

// The current time to the minute, kept up to date. It is null in the HTML from
// the server, whose clock would not match the one in the browser.
export function useNow() {
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / MINUTE) * MINUTE,
    () => null,
  );
}
