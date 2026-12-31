import { AppHeader } from "./AppShell";

// Placeholder with the real header, shown while a logged-in page loads.
export default function PageLoading({ role }) {
  const isEmployee = role === "employee";
  return (
    <>
      <AppHeader role={role} />
      <main>
        <p role="status" className="sr-only">
          Loading…
        </p>
        {isEmployee && <div aria-hidden className="h-96 bg-plum" />}
        <div
          aria-hidden
          className="mx-auto max-w-6xl animate-pulse px-4 py-8 motion-reduce:animate-none sm:px-6 sm:py-10"
        >
          <div className="h-9 w-56 rounded-lg bg-line" />
          <div className="mt-6 h-11 w-full max-w-md rounded-lg bg-line" />
          <div className="mt-6 h-72 rounded-xl bg-line" />
        </div>
      </main>
    </>
  );
}
