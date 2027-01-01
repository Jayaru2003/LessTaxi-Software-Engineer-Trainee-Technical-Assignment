import AppShell from "@/components/AppShell";
import Conversation from "@/components/Conversation";
import { ButtonLink, PageHeader } from "@/components/ui";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Messages | HR & Attendance" };

export default async function EmployeeMessagesPage() {
  const user = await requireUser("employee");
  const conversation = await apiGet(`/conversations/${user.id}`);

  return (
    <AppShell user={user}>
      <PageHeader
        title="Messages"
        description="Your conversation with the administrators. All of them can read it."
      >
        <ButtonLink href="/employee/requests" variant="secondary">
          Request time off
        </ButtonLink>
      </PageHeader>
      <Conversation conversation={conversation} role="employee" />
    </AppShell>
  );
}
