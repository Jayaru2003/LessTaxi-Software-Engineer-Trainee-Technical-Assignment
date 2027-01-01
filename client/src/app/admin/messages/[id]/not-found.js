import { AppHeader } from "@/components/AppShell";
import { ButtonLink, EmptyState } from "@/components/ui";

export default function EmployeeNotFound() {
  return (
    <>
      <AppHeader role="admin" />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="sr-only">Employee not found</h1>
        <EmptyState
          title="Employee not found"
          action={<ButtonLink href="/admin">Go to employees</ButtonLink>}
        >
          Check the link, or find them in the list.
        </EmptyState>
      </main>
    </>
  );
}
