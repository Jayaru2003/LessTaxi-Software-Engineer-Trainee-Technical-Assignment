"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { toInputTime } from "@/lib/dates";
import { reportPath } from "@/lib/routes";
import { Button, ButtonLink, ErrorMessage, TextField } from "./ui";

// Corrects a session, or adds a missing one when `session` is not given.
// Times are typed in the business timezone; the server converts and checks them.
export default function SessionForm({ employee, session, timeZone, backHref }) {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isOpen = session && !session.checkOutAt;

  async function handleSubmit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setError(null);
    setIsSubmitting(true);
    try {
      const { session: saved } = session
        ? await apiRequest(`/sessions/${session.id}`, { method: "PATCH", body })
        : await apiRequest("/sessions", {
            method: "POST",
            body: { ...body, employeeId: employee.id },
          });
      // The month of the saved session, which may differ from the one before.
      router.push(reportPath(employee.id, saved.workDate.slice(0, 7)));
      router.refresh();
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") {
        router.replace("/login");
        return;
      }
      setError(requestError);
      setIsSubmitting(false);
    }
  }

  return (
    <form
      method="post"
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-line bg-white p-5 sm:p-8"
    >
      <div className="space-y-5">
        <ErrorMessage>{error?.message}</ErrorMessage>
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <TextField
            label="Check-in"
            name="checkInAt"
            type="datetime-local"
            defaultValue={session && toInputTime(session.checkInAt, timeZone)}
            error={error?.fields.checkInAt}
          />
          <TextField
            label="Check-out"
            name="checkOutAt"
            type="datetime-local"
            defaultValue={
              session?.checkOutAt && toInputTime(session.checkOutAt, timeZone)
            }
            hint={
              isOpen ? "Leave empty if they are still working." : undefined
            }
            error={error?.fields.checkOutAt}
          />
        </div>
        <TextField
          label="Reason"
          name="reason"
          maxLength={200}
          autoComplete="off"
          hint="The employee sees this next to the session."
          error={error?.fields.reason}
        />
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? "Saving…"
            : session
              ? "Save correction"
              : "Add session"}
        </Button>
        <ButtonLink href={backHref} variant="secondary">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
