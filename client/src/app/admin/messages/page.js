import Link from "next/link";
import AppShell from "@/components/AppShell";
import { Avatar, ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { formatDateTime } from "@/lib/dates";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Messages | HR & Attendance" };

export default async function AdminMessagesPage() {
  const user = await requireUser("admin");
  const { timeZone, conversations } = await apiGet("/conversations");

  return (
    <AppShell user={user}>
      <PageHeader
        title="Messages"
        description="Conversations with employees, shared by all administrators."
      />
      {conversations.length === 0 ? (
        <EmptyState
          title="No messages yet"
          action={<ButtonLink href="/admin">Choose an employee</ButtonLink>}
        >
          Employees can write to you, or you can start from an employee’s
          profile.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
          {conversations.map(({ employee, lastMessage, unread }) => (
            <li key={employee.id}>
              <Link
                href={`/admin/messages/${employee.id}`}
                className="flex items-center gap-3 px-4 py-3.5 -outline-offset-2! hover:bg-canvas sm:px-6"
              >
                <Avatar employee={employee} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap justify-between gap-x-4">
                    <span className="font-semibold break-words">
                      {employee.fullName}
                    </span>
                    <span className="text-sm text-muted">
                      {formatDateTime(lastMessage.createdAt, timeZone)}
                    </span>
                  </span>
                  <span
                    className={`block truncate text-sm ${unread ? "font-semibold" : "text-muted"}`}
                  >
                    {lastMessage.fromAdmin && "Administrator: "}
                    {lastMessage.text}
                  </span>
                </span>
                {unread > 0 && (
                  <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-marigold px-1.5 text-sm font-semibold text-plum-deep tabular-nums">
                    {unread}
                    <span className="sr-only"> new</span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
