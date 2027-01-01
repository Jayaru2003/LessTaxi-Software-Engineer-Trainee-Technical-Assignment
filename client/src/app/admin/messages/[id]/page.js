import AppShell from "@/components/AppShell";
import Conversation from "@/components/Conversation";
import { ButtonLink, PageHeader } from "@/components/ui";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Conversation | HR & Attendance" };

export default async function AdminConversationPage({ params }) {
  const user = await requireUser("admin");
  const { id } = await params;
  const conversation = await apiGet(`/conversations/${encodeURIComponent(id)}`);
  const { employee } = conversation;

  return (
    <AppShell user={user}>
      <PageHeader
        title={employee.fullName}
        description={`${employee.employeeId}${employee.isActive ? "" : ", deactivated"}`}
        back={{ href: "/admin/messages", label: "Messages" }}
      >
        <ButtonLink href={`/admin/employees/${employee.id}`} variant="secondary">
          View profile
        </ButtonLink>
      </PageHeader>
      <Conversation key={employee.id} conversation={conversation} role="admin" />
    </AppShell>
  );
}
