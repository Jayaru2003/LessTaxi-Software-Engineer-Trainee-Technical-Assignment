// The page a user belongs on after logging in.
export function homePathFor(user) {
  if (user.mustChangePassword) return "/change-password";
  return user.role === "admin" ? "/admin" : "/employee";
}
