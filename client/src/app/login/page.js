import { redirect } from "next/navigation";
import AuthCard from "@/components/AuthCard";
import LoginForm from "@/components/LoginForm";
import { homePathFor } from "@/lib/routes";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Log in | HR & Attendance" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user));

  return (
    <AuthCard
      title="Log in"
      description="Use the email and password for your work account."
    >
      <LoginForm />
    </AuthCard>
  );
}
