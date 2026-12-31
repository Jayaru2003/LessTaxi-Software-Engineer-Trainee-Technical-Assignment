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

// The photo of an employee who has one. The version changes with every upload.
export function photoPath({ id, photoVersion }) {
  return `/api/employees/${id}/photo?v=${photoVersion}`;
}
