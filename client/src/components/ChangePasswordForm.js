"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest, RequestError } from "@/lib/api";
import { homePathFor } from "@/lib/routes";
import { Button, ErrorMessage, TextField } from "./ui";

export default function ChangePasswordForm({ isTemporary }) {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = form.get("newPassword");
    setError(null);

    // Only the browser knows about the confirmation field, so check it here.
    if (newPassword !== form.get("confirmPassword")) {
      setError(
        new RequestError("Please check the highlighted fields.", {
          fields: { confirmPassword: "The passwords do not match." },
        }),
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const { user } = await apiRequest("/auth/change-password", {
        method: "POST",
        body: { currentPassword: form.get("currentPassword"), newPassword },
      });
      router.replace(homePathFor(user));
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") {
        router.replace("/login");
        return;
      }
      setError(requestError);
      setIsSubmitting(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="space-y-4">
      <ErrorMessage>{error?.message}</ErrorMessage>
      <TextField
        label={isTemporary ? "Temporary password" : "Current password"}
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        error={error?.fields.currentPassword}
      />
      <TextField
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters, with a letter and a number."
        error={error?.fields.newPassword}
      />
      <TextField
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        error={error?.fields.confirmPassword}
      />
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
