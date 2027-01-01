import Link from "next/link";
import AppShell from "@/components/AppShell";
import LinkLabel from "@/components/LinkLabel";
import RequestCard from "@/components/RequestCard";
import { Avatar, ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Time off requests | HR & Attendance" };

const filters = [
  { status: "pending", label: "Waiting", empty: "No requests are waiting" },
  { status: "approved", label: "Approved", empty: "No approved requests" },
  { status: "declined", label: "Declined", empty: "No declined requests" },
  { status: "all", label: "All", empty: "No requests yet" },
];

export default async function AdminRequestsPage({ searchParams }) {
  const user = await requireUser("admin");
  const { status } = await searchParams;
  const filter = filters.find((option) => option.status === status) ?? filters[0];
  const { timeZone, requests } = await apiGet(
    `/leave-requests?status=${filter.status}`,
  );

  return (
    <AppShell user={user}>
      <PageHeader
        title="Time off requests"
        description="Leave and days off that employees have asked for."
      />
      <nav aria-label="Filter by status" className="mb-5 flex flex-wrap gap-1">
        {filters.map((option) => (
          <Link
            key={option.status}
            href={`/admin/requests?status=${option.status}`}
            aria-current={option === filter ? "true" : undefined}
            className={`inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors ${option === filter ? "bg-line text-plum" : "text-muted hover:text-ink"}`}
          >
            <LinkLabel>{option.label}</LinkLabel>
          </Link>
        ))}
      </nav>
      {requests.length === 0 ? (
        <EmptyState title={filter.empty}>
          Requests appear here when employees send them.
        </EmptyState>
      ) : (
        <ul className="max-w-3xl space-y-8">
          {requests.map(({ employee, ...request }) => (
            <li key={request.id}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar employee={employee} />
                  <div className="min-w-0">
                    <Link
                      href={`/admin/employees/${employee.id}`}
                      className="font-semibold break-words text-plum underline-offset-4 hover:underline"
                    >
                      {employee.fullName}
                    </Link>
                    <p className="text-sm break-words text-muted">
                      {employee.employeeId}, {employee.department}
                    </p>
                  </div>
                </div>
                <ButtonLink
                  href={`/admin/messages/${employee.id}`}
                  variant="secondary"
                >
                  Message
                </ButtonLink>
              </div>
              <RequestCard request={request} role="admin" timeZone={timeZone} />
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
