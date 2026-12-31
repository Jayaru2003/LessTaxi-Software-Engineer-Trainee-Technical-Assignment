"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { Button, ErrorMessage } from "./ui";

export default function LogoutButton({ className = "" }) {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [isSending, setIsSending] = useState(false);

  async function handleLogout() {
    setError(null);
    setIsSending(true);
    try {
      await apiRequest("/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh(); // drop any cached pages of the previous user
    } catch (requestError) {
      setError(requestError.message);
      setIsSending(false);
    }
  }

  return (
    <div className="space-y-3">
      <ErrorMessage>{error}</ErrorMessage>
      <Button
        variant="secondary"
        disabled={isSending}
        onClick={handleLogout}
        className={className}
      >
        {isSending ? "Logging out…" : "Log out"}
      </Button>
    </div>
  );
}
