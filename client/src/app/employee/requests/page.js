import AppShell from "@/components/AppShell";
import MarkDecisionsRead from "@/components/MarkDecisionsRead";
import RequestCard from "@/components/RequestCard";
import RequestForm from "@/components/RequestForm";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Time off | HR & Attendance" };

export default async function EmployeeRequestsPage() {
  const user = await requireUser("employee");
  const { today, timeZone, requests } = await apiGet("/leave-requests/mine");

  return (
    <AppShell user={user}>
      <MarkDecisionsRead
        decisions={requests.map(({ decidedAt }) => decidedAt).join()}
      />
      <PageHeader
        title="Time off"
        description="Ask an administrator for leave or a day off."
      >
        <ButtonLink href="/employee/messages" variant="secondary">
          Message an administrator
        </ButtonLink>
      </PageHeader>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <RequestForm today={today} />
        <section aria-labelledby="requests-heading">
          <h2
            id="requests-heading"
            className="mb-4 font-display text-xl font-semibold"
          >
            My requests
          </h2>
          {requests.length === 0 ? (
            <EmptyState title="No requests yet">
              Requests you send appear here with their decision.
            </EmptyState>
          ) : (
            <ul className="space-y-4">
              {requests.map((request) => (
                <li key={request.id}>
                  <RequestCard
                    request={request}
                    role="employee"
                    timeZone={timeZone}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
