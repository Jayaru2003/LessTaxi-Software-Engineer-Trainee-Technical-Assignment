// The page a user belongs on after logging in.
export function homePathFor(user) {
  if (user.mustChangePassword) return "/change-password";
  return user.role === "admin" ? "/admin" : "/employee";
}

// The attendance report of one employee. Without a month it shows the current one.
export function reportPath(employeeId, month) {
  return `/admin/reports?${new URLSearchParams({
    employee: employeeId,
    ...(month && { month }),
  })}`;
}
