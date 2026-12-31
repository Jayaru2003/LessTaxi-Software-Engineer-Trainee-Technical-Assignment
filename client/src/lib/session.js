import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { API_URL } from "./config.mjs";
import { homePathFor } from "./routes";

// For server components. Asks the API who is logged in; returns null if nobody is.
export async function getCurrentUser() {
  const cookieStore = await cookies();
  if (!cookieStore.has("token")) return null;

  const response = await fetch(`${API_URL}/api/auth/me`, {
    headers: { Cookie: cookieStore.toString() },
    cache: "no-store",
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`The API returned ${response.status}`);
  return (await response.json()).user;
}

// Call at the top of a protected page. Sends anyone else to the right place.
// This is for navigation only: the API checks permissions again on every request.
export async function requireUser(role) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword || user.role !== role) redirect(homePathFor(user));
  return user;
}

// For server components. Reads data from the API as the logged-in user.
export async function apiGet(path) {
  const cookieStore = await cookies();
  const response = await fetch(`${API_URL}/api${path}`, {
    headers: { Cookie: cookieStore.toString() },
    cache: "no-store",
  });
  if (response.status === 401) redirect("/login");
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`The API returned ${response.status}`);
  return response.json();
}
