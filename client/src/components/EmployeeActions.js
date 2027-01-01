"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import TemporaryPassword from "./TemporaryPassword";
import { Button, ErrorMessage } from "./ui";

// Account actions on the profile page. Those with lasting effects ask first.
export default function EmployeeActions({ employee }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(null); // "deactivate", "reset", "promote" or null
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState(null);
  const [newPassword, setNewPassword] = useState(null);

  async function run(action) {
    setError(null);
    setIsBusy(true);
    try {
      await action();
      setConfirming(null);
      router.refresh(); // reload the details shown above
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") router.replace("/login");
      else setError(requestError.message);
    } finally {
      setIsBusy(false);
    }
  }

  const setActive = (isActive) =>
    run(() =>
      apiRequest(`/employees/${employee.id}/status`, {
        method: "PATCH",
        body: { isActive },
      }),
    );

  const resetPassword = () =>
    run(async () => {
      const { temporaryPassword } = await apiRequest(
        `/employees/${employee.id}/reset-password`,
        { method: "POST" },
      );
      setNewPassword(temporaryPassword);
    });

  const promote = async () => {
    setError(null);
    setIsBusy(true);
    try {
      await apiRequest(`/employees/${employee.id}/promote`, { method: "POST" });
      // Administrators have no employee profile, so this page no longer exists.
      router.replace("/admin");
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") router.replace("/login");
      else setError(requestError.message);
      setIsBusy(false);
    }
  };

  const confirmations = {
    deactivate: {
      question: `Deactivate ${employee.fullName}?`,
      detail:
        "They will be logged out now and cannot log in until you reactivate them. Their records are kept.",
      label: "Deactivate",
      onConfirm: () => setActive(false),
    },
    reset: {
      question: `Reset the password for ${employee.fullName}?`,
      detail:
        "Their current password stops working and they will be logged out. You will get a new temporary password to share.",
      label: "Reset password",
      onConfirm: resetPassword,
    },
    promote: {
      question: `Make ${employee.fullName} an administrator?`,
      detail:
        "They will be able to manage all employees and attendance. They leave the employee list, can no longer check in, and their attendance report is no longer shown. This cannot be undone in the app.",
      label: "Make administrator",
      onConfirm: promote,
    },
  };
  const confirmation = confirmations[confirming];

  return (
    <section
      aria-labelledby="account-heading"
      className="space-y-4 rounded-xl border border-line bg-white p-6"
    >
      <h2 id="account-heading" className="font-display text-xl font-semibold">
        Account access
      </h2>
      <p className="text-sm text-muted">
        {employee.isActive
          ? employee.mustChangePassword
            ? "Can log in. Still using a temporary password."
            : "Can log in with their own password."
          : "Cannot log in until the account is reactivated."}
      </p>
      <ErrorMessage>{error}</ErrorMessage>
      {newPassword && (
        <TemporaryPassword
          title="The password was reset"
          email={employee.email}
          password={newPassword}
        />
      )}

      {confirmation ? (
        <div className="rounded-lg bg-canvas p-4">
          <p className="font-semibold">{confirmation.question}</p>
          <p className="mt-1 text-sm text-muted">{confirmation.detail}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              variant="danger"
              disabled={isBusy}
              onClick={confirmation.onConfirm}
            >
              {isBusy ? "Working…" : confirmation.label}
            </Button>
            <Button
              variant="secondary"
              autoFocus
              disabled={isBusy}
              onClick={() => setConfirming(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            disabled={isBusy}
            onClick={() => setConfirming("reset")}
          >
            Reset password
          </Button>
          {employee.isActive && (
            <Button
              variant="secondary"
              disabled={isBusy}
              onClick={() => setConfirming("promote")}
            >
              Make administrator
            </Button>
          )}
          {employee.isActive ? (
            <Button
              variant="secondary"
              disabled={isBusy}
              onClick={() => setConfirming("deactivate")}
            >
              Deactivate
            </Button>
          ) : (
            <Button disabled={isBusy} onClick={() => setActive(true)}>
              Reactivate
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
