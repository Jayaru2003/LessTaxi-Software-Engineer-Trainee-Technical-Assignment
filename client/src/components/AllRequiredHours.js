"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDuration, formatFullDate } from "@/lib/dates";
import HoursForm from "./HoursForm";
import { Button, ButtonLink } from "./ui";

function countEmployees(count) {
  return `${count} ${count === 1 ? "employee" : "employees"}`;
}

// Sets the required hours of every employee, then says what was changed.
export default function AllRequiredHours({ today, employees, minutesPerDay }) {
  const router = useRouter();
  const [saved, setSaved] = useState(null);

  if (saved) {
    return (
      <div className="space-y-4">
        <p
          role="status"
          className="rounded-xl border border-green-300 bg-green-50 p-5 font-semibold"
        >
          Required hours are {formatDuration(saved.hoursPerDay * 60)} per day for{" "}
          {countEmployees(saved.employees)}, from{" "}
          {formatFullDate(saved.fromDate)}.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/admin">Go to employees</ButtonLink>
          <Button variant="secondary" onClick={() => setSaved(null)}>
            Change again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-white p-5 sm:p-8">
      <HoursForm
        path="/employees/required-hours"
        minutesPerDay={minutesPerDay}
        today={today}
        submitLabel={`Set hours for ${countEmployees(employees)}`}
        onSaved={(reply, values) => {
          setSaved({ ...values, employees: reply.employees });
          router.refresh(); // update the current hours shown beside this
        }}
        cancelButton={
          <ButtonLink href="/admin" variant="secondary">
            Cancel
          </ButtonLink>
        }
      />
    </div>
  );
}
