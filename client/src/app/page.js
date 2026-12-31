import { redirect } from "next/navigation";
import { homePathFor } from "@/lib/routes";
import { getCurrentUser } from "@/lib/session";

export default async function IndexPage() {
  const user = await getCurrentUser();
  redirect(user ? homePathFor(user) : "/login");
}
