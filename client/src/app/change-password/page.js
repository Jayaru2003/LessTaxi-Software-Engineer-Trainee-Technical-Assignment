import Link from "next/link";
import { redirect } from "next/navigation";
import AuthCard from "@/components/AuthCard";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import LogoutButton from "@/components/LogoutButton";
import { homePathFor } from "@/lib/routes";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Change password | HR & Attendance" };

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <AuthCard
      title="Change password"
      description={
        user.mustChangePassword
          ? "You logged in with a temporary password. Choose your own to continue."
          : "Your other devices will be logged out."
      }
    >
      <ChangePasswordForm isTemporary={user.mustChangePassword} />
      <div className="mt-4 text-sm">
        {user.mustChangePassword ? (
          <LogoutButton />
        ) : (
          <Link
            href={homePathFor(user)}
            className="text-blue-900 underline underline-offset-4"
          >
            Cancel
          </Link>
        )}
      </div>
    </AuthCard>
  );
}
