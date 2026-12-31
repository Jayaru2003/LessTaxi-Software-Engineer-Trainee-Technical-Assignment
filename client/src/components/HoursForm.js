"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { Button, ErrorMessage, TextField } from "./ui";

// Sets required hours from a date, for one employee or for all of them.
// `onSaved` receives the reply of the API and the values that were sent.
export default function HoursForm({
  path,
  minutesPerDay,
  today,
  submitLabel,
  autoFocus = false,
  onSaved,
  cancelButton,
}) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = {
      // An empty field becomes 0, which the server refuses with a message.
      hoursPerDay: Number(form.get("hoursPerDay")),
      fromDate: form.get("fromDate"),
    };
    setError(null);
    setIsSaving(true);
    try {
      onSaved(await apiRequest(path, { method: "PUT", body }), body);
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") router.replace("/login");
      else setError(requestError);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="space-y-5">
      <ErrorMessage>{error?.message}</ErrorMessage>
      <TextField
        label="Hours per day"
        name="hoursPerDay"
        type="number"
        min="0.25"
        max="24"
        step="0.25"
        inputMode="decimal"
        autoFocus={autoFocus}
        defaultValue={minutesPerDay / 60}
        hint="For example 7.5 for 7 hours 30 minutes."
        error={error?.fields.hoursPerDay}
      />
      <TextField
        label="Applies from"
        name="fromDate"
        type="date"
        defaultValue={today}
        hint="Earlier days keep their hours. Changes planned after this date are replaced."
        error={error?.fields.fromDate}
      />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving…" : submitLabel}
        </Button>
        {cancelButton}
      </div>
    </form>
  );
}
