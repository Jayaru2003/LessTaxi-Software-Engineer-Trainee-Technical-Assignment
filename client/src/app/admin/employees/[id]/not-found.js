import { AppHeader } from "@/components/AppShell";
import { BackLink } from "@/components/ui";

export default function EmployeeNotFound() {
  return (
    <>
      <AppHeader role="admin" />
      <main className="mx-auto max-w-5xl space-y-4 px-4 py-8">
        <h1 className="text-2xl font-semibold">Employee not found</h1>
        <p className="text-slate-600">
          Check the link, or find them in the list.
        </p>
        <BackLink href="/admin">Back to employees</BackLink>
      </main>
    </>
  );
}
