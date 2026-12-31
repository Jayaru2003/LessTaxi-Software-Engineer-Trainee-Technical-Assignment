"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { Button, ErrorMessage } from "./ui";

export default function LogoutButton() {
  const router = useRouter();
  const [error, setError] = useState(null);

  async function handleLogout() {
    setError(null);
    try {
      await apiRequest("/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh(); // drop any cached pages of the previous user
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <ErrorMessage>{error}</ErrorMessage>
      <Button variant="secondary" onClick={handleLogout}>
        Log out
      </Button>
    </div>
  );
}
