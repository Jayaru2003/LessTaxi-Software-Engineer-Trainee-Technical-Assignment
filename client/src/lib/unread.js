const EVENT = "unread-changed";

// Call after reading messages or deciding a request, so that the numbers in the
// navigation are updated at once.
export function announceUnreadChange() {
  window.dispatchEvent(new Event(EVENT));
}

export function onUnreadChange(listener) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
