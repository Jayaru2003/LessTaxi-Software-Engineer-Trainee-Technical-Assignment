"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { Button, ErrorMessage, TextArea, TextField } from "./ui";

const kinds = [
  { kind: "leave", label: "Leave", detail: "One or more days" },
  { kind: "off", label: "Day off", detail: "A single day" },
];

// Asks an administrator for leave or a day off.
export default function RequestForm({ today }) {
  const router = useRouter();
  const [kind, setKind] = useState("leave");
  const [error, setError] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setError(null);
    setIsSent(false);
    setIsSending(true);
    try {
      await apiRequest("/leave-requests", { method: "POST", body });
      form.reset();
      setIsSent(true);
      router.refresh();
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") router.replace("/login");
      else setError(requestError);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section
      aria-labelledby="request-heading"
      className="rounded-xl border border-line bg-white p-6"
    >
      <h2 id="request-heading" className="font-display text-xl font-semibold">
        New request
      </h2>
      <form
        method="post"
        onSubmit={handleSubmit}
        noValidate
        className="mt-4 space-y-5"
      >
        <ErrorMessage>{error?.message}</ErrorMessage>
        <fieldset>
          <legend className="text-sm font-semibold">Type</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {kinds.map((option) => (
              <label
                key={option.kind}
                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-field p-3 has-checked:border-plum has-checked:bg-canvas"
              >
                <input
                  type="radio"
                  name="kind"
                  value={option.kind}
                  checked={kind === option.kind}
                  onChange={() => setKind(option.kind)}
                  className="mt-1 accent-plum"
                />
                <span>
                  <span className="block font-semibold">{option.label}</span>
                  <span className="block text-sm text-muted">
                    {option.detail}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className={kind === "leave" ? "grid gap-5 sm:grid-cols-2" : ""}>
          <TextField
            label={kind === "leave" ? "First day" : "Date"}
            name="startDate"
            type="date"
            min={today}
            error={error?.fields.startDate}
          />
          {kind === "leave" && (
            <TextField
              label="Last day"
              name="endDate"
              type="date"
              min={today}
              error={error?.fields.endDate}
            />
          )}
        </div>
        <TextArea
          label="Reason"
          name="reason"
          rows={3}
          maxLength={500}
          error={error?.fields.reason}
        />
        <Button type="submit" disabled={isSending}>
          {isSending ? "Sending…" : "Send request"}
        </Button>
        <p role="status" className="text-sm font-medium text-green-800 empty:hidden">
          {isSent && "Request sent. You will see the decision here."}
        </p>
      </form>
    </section>
  );
}
