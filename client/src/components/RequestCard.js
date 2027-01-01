"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { formatDateTime, formatFullDate } from "@/lib/dates";
import { announceUnreadChange } from "@/lib/unread";
import { Button, ErrorMessage, TextField } from "./ui";

const statuses = {
  pending: { label: "Waiting for a decision", color: "bg-marigold/25 text-ink" },
  approved: { label: "Approved", color: "bg-green-100 text-green-900" },
  declined: { label: "Declined", color: "bg-red-100 text-red-900" },
  cancelled: { label: "Cancelled", color: "bg-track text-muted" },
};

// What can be done with a request, by role and status.
const actions = {
  approve: {
    label: "Approve",
    question: "Approve this request?",
    confirm: "Approve",
    variant: "primary",
    status: "approved",
  },
  decline: {
    label: "Decline",
    question: "Decline this request?",
    confirm: "Decline",
    variant: "danger",
    status: "declined",
  },
  withdraw: {
    label: "Withdraw approval",
    question: "Withdraw the approval? The request becomes declined.",
    confirm: "Withdraw approval",
    variant: "danger",
    status: "declined",
  },
  cancel: {
    label: "Cancel request",
    question: "Cancel this request?",
    confirm: "Cancel request",
    variant: "danger",
  },
};

const available = {
  admin: { pending: ["approve", "decline"], approved: ["withdraw"] },
  employee: { pending: ["cancel"] },
};

function describeDays({ startDate, endDate }) {
  if (startDate === endDate) return formatFullDate(startDate);
  const days = (Date.parse(endDate) - Date.parse(startDate)) / 86_400_000 + 1;
  return `${formatFullDate(startDate)} to ${formatFullDate(endDate)}, ${days} days`;
}

// One request for leave or a day off, with the actions for `role`.
// `onChanged` runs after an action; by default the page is reloaded.
export default function RequestCard({ request, role, timeZone, onChanged }) {
  const router = useRouter();
  const [chosen, setChosen] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState(null);
  const reload = onChanged ?? (() => router.refresh());
  const names = available[role][request.status] ?? [];
  // The status may change while a question is open.
  const action = names.includes(chosen) ? actions[chosen] : null;
  const status = statuses[request.status];

  async function handleSubmit(event) {
    event.preventDefault();
    const note = new FormData(event.currentTarget).get("note");
    setError(null);
    setIsBusy(true);
    try {
      if (action.status) {
        await apiRequest(`/leave-requests/${request.id}`, {
          method: "PATCH",
          body: { status: action.status, note },
        });
      } else {
        await apiRequest(`/leave-requests/${request.id}/cancel`, {
          method: "POST",
        });
      }
      setChosen(null);
      announceUnreadChange();
      reload();
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") {
        router.replace("/login");
        return;
      }
      setError(requestError.message);
      // Someone else was first, so show what they decided.
      if (requestError.code === "REQUEST_CHANGED") reload();
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-line bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="font-semibold">
          {request.kind === "off" ? "Day off" : "Leave"}
        </p>
        <span
          className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${status.color}`}
        >
          {status.label}
        </span>
      </div>
      <p className="tabular-nums">{describeDays(request)}</p>
      <p className="mt-2 break-words whitespace-pre-wrap">{request.reason}</p>
      <p className="mt-2 text-sm text-muted">
        Requested {formatDateTime(request.createdAt, timeZone)}
      </p>
      {request.decidedAt && (
        <p className="text-sm break-words text-muted">
          {status.label}
          {request.decidedBy && ` by ${request.decidedBy}`}
          {request.decisionNote && `: ${request.decisionNote}`}
        </p>
      )}

      {error && (
        <div className="mt-3">
          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}
      {action ? (
        <form
          method="post"
          onSubmit={handleSubmit}
          className="mt-4 space-y-4 rounded-lg bg-canvas p-4"
        >
          <p className="font-semibold">{action.question}</p>
          {action.status && (
            <TextField
              label="Note (optional)"
              id={`note-${request.id}`}
              name="note"
              maxLength={200}
              autoComplete="off"
              autoFocus
              hint="The employee sees this."
            />
          )}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant={action.variant} disabled={isBusy}>
              {isBusy ? "Working…" : action.confirm}
            </Button>
            <Button
              variant="secondary"
              autoFocus={!action.status}
              disabled={isBusy}
              onClick={() => setChosen(null)}
            >
              Back
            </Button>
          </div>
        </form>
      ) : (
        names.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-3">
            {names.map((name) => (
              <Button
                key={name}
                variant={name === "approve" ? "primary" : "secondary"}
                onClick={() => {
                  setError(null);
                  setChosen(name);
                }}
              >
                {actions[name].label}
              </Button>
            ))}
          </div>
        )
      )}
    </div>
  );
}
