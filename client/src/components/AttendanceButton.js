"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { apiRequest } from "@/lib/api";
import { Button, ErrorMessage } from "./ui";

// Checks in or out. The server records the time and has the final say.
export default function AttendanceButton({ isCheckedIn }) {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const [error, setError] = useState(null);
  const isBusy = isSending || isRefreshing;

  async function handleClick() {
    setError(null);
    setIsSending(true);
    try {
      await apiRequest(`/attendance/${isCheckedIn ? "check-out" : "check-in"}`, {
        method: "POST",
      });
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") {
        router.replace("/login");
        return;
      }
      setError(requestError.message);
      // No code means no answer from the API. Refreshing would fail as well, and
      // replace this page with the browser's own error page.
      if (!requestError.code) {
        setIsSending(false);
        return;
      }
    }
    setIsSending(false);
    // Also after a refusal: another tab or device may have changed the state.
    startRefresh(() => router.refresh());
  }

  return (
    <div className="space-y-3">
      <ErrorMessage>{error}</ErrorMessage>
      <Button
        disabled={isBusy}
        onClick={handleClick}
        className="w-full sm:w-auto sm:min-w-40"
      >
        {isBusy ? "Working…" : isCheckedIn ? "Check out" : "Check in"}
      </Button>
    </div>
  );
}
