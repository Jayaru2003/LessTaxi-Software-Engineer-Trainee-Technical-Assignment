import { AppHeader } from "./AppShell";

// Placeholder with the real header, shown while a logged-in page loads.
export default function PageLoading({ role }) {
  return (
    <>
      <AppHeader role={role} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <p role="status" className="sr-only">
          Loading…
        </p>
        <div aria-hidden className="animate-pulse motion-reduce:animate-none">
          <div className="h-4 w-40 rounded bg-slate-200" />
          <div className="mt-3 h-7 w-56 rounded bg-slate-200" />
          <div className="mt-6 h-40 rounded-lg bg-slate-200" />
          <div className="mt-6 h-40 rounded-lg bg-slate-200" />
        </div>
      </main>
    </>
  );
}
