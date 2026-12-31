import { AppHeader } from "@/components/AppShell";
import { ButtonLink, EmptyState } from "@/components/ui";

export default function SessionNotFound() {
  return (
    <>
      <AppHeader role="admin" />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="sr-only">Session not found</h1>
        <EmptyState
          title="Session not found"
          action={<ButtonLink href="/admin/reports">Go to reports</ButtonLink>}
        >
          Check the link, or open the session from the attendance report.
        </EmptyState>
      </main>
    </>
  );
}
