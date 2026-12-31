"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDuration, formatFullDate } from "@/lib/dates";
import HoursForm from "./HoursForm";
import { Button } from "./ui";

// The hours an employee should work per day, on the profile page.
export default function RequiredHours({ employeeId, requiredHours }) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const { today, minutesPerDay, changes } = requiredHours;

  return (
    <section
      aria-labelledby="hours-heading"
      className="rounded-xl border border-line bg-white p-6"
    >
      <h2 id="hours-heading" className="font-display text-xl font-semibold">
        Required hours
      </h2>
      <p role="status" className="mt-2">
        <span className="font-display text-2xl font-semibold tabular-nums">
          {formatDuration(minutesPerDay)}
        </span>{" "}
        <span className="text-muted">per day</span>
      </p>

      {changes.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-muted tabular-nums">
          {changes.toReversed().map((change) => (
            <li key={change.fromDate}>
              {formatDuration(change.minutesPerDay)} from{" "}
              {formatFullDate(change.fromDate)}
            </li>
          ))}
        </ul>
      )}

      {isEditing ? (
        <div className="mt-5">
          <HoursForm
            path={`/employees/${employeeId}/required-hours`}
            minutesPerDay={minutesPerDay}
            today={today}
            submitLabel="Save hours"
            autoFocus
            onSaved={() => {
              setIsEditing(false);
              router.refresh();
            }}
            cancelButton={
              <Button variant="secondary" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
            }
          />
        </div>
      ) : (
        <Button
          variant="secondary"
          className="mt-4"
          onClick={() => setIsEditing(true)}
        >
          Change hours
        </Button>
      )}
    </section>
  );
}
