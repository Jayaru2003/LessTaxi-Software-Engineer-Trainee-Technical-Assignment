import { ButtonLink } from "@/components/ui";

export const metadata = { title: "Page not found | HR & Attendance" };

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 px-4">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="text-slate-600">
        The address may be mistyped, or the page may have moved.
      </p>
      <ButtonLink href="/">Go to the home page</ButtonLink>
    </main>
  );
}
