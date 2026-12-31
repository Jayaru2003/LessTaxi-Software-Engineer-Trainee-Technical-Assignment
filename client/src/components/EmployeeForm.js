"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import TemporaryPassword from "./TemporaryPassword";
import { Button, ButtonLink, ErrorMessage, TextField } from "./ui";

// Adds an employee, or edits one when `employee` is given.
export default function EmployeeForm({ employee }) {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setError(null);
    setIsSubmitting(true);
    try {
      if (employee) {
        await apiRequest(`/employees/${employee.id}`, { method: "PATCH", body });
        router.push(`/admin/employees/${employee.id}`);
        router.refresh();
      } else {
        setCreated(await apiRequest("/employees", { method: "POST", body }));
        setIsSubmitting(false);
      }
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") {
        router.replace("/login");
        return;
      }
      setError(requestError);
      setIsSubmitting(false);
    }
  }

  if (created) {
    return (
      <div className="max-w-xl space-y-4">
        <TemporaryPassword
          title={`${created.employee.fullName} was added as ${created.employee.employeeId}`}
          email={created.employee.email}
          password={created.temporaryPassword}
        />
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={`/admin/employees/${created.employee.id}`}>
            View profile
          </ButtonLink>
          <Button variant="secondary" onClick={() => setCreated(null)}>
            Add another
          </Button>
        </div>
      </div>
    );
  }

  const fields = [
    { name: "fullName", label: "Full name" },
    { name: "email", label: "Email", type: "email", hint: "Used to log in." },
    { name: "phone", label: "Phone", type: "tel" },
    { name: "department", label: "Department" },
    { name: "designation", label: "Designation" },
  ];

  return (
    <form
      method="post"
      onSubmit={handleSubmit}
      noValidate
      className="max-w-xl space-y-4 rounded-lg border border-slate-200 bg-white p-6"
    >
      <ErrorMessage>{error?.message}</ErrorMessage>
      {fields.map((field) => (
        <TextField
          key={field.name}
          {...field}
          defaultValue={employee?.[field.name]}
          autoComplete="off"
          error={error?.fields[field.name]}
        />
      ))}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : employee ? "Save changes" : "Add employee"}
      </Button>
    </form>
  );
}
