import MessagePage from "@/components/MessagePage";
import { ButtonLink } from "@/components/ui";

export const metadata = { title: "Page not found | HR & Attendance" };

export default function NotFoundPage() {
  return (
    <MessagePage
      title="Page not found"
      action={
        <ButtonLink href="/" variant="marigold">
          Go to the home page
        </ButtonLink>
      }
    >
      The address may be mistyped, or the page may have moved.
    </MessagePage>
  );
}
