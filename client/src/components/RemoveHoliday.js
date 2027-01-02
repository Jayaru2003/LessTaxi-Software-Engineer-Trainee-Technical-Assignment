"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { Button, ErrorMessage } from "./ui";

// Removes a holiday from everyone's calendar, after asking once more.
export default function RemoveHoliday({ date, name }) {
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleRemove() {
    setError(null);
    setIsBusy(true);
    try {
      await apiRequest(
        `/calendar/holidays?${new URLSearchParams({ date, name })}`,
        { method: "DELETE" },
      );
      router.refresh();
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") router.replace("/login");
      else setError(requestError.message);
      setIsBusy(false);
    }
  }

  if (!isConfirming) {
    return (
      <button
        type="button"
        aria-label={`Remove ${name}`}
        onClick={() => setIsConfirming(true)}
        className="min-h-11 shrink-0 text-sm font-medium text-plum underline-offset-4 hover:underline"
      >
        Remove
      </button>
    );
  }
  return (
    <div className="shrink-0 space-y-2">
      <ErrorMessage>{error}</ErrorMessage>
      <Button
        variant="danger"
        disabled={isBusy}
        onClick={handleRemove}
        className="w-full"
      >
        {isBusy ? "Removing…" : "Remove"}
      </Button>
      <Button
        variant="secondary"
        autoFocus
        disabled={isBusy}
        onClick={() => setIsConfirming(false)}
        className="w-full"
      >
        Cancel
      </Button>
    </div>
  );
}
