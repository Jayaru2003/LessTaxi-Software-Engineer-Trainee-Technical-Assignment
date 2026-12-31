"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { homePathFor } from "@/lib/routes";
import PasswordField from "./PasswordField";
import { Button, ErrorMessage, TextField } from "./ui";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setIsSubmitting(true);
    try {
      const { user } = await apiRequest("/auth/login", {
        method: "POST",
        body: { email: form.get("email"), password: form.get("password") },
      });
      router.replace(homePathFor(user));
    } catch (requestError) {
      setError(requestError);
      setIsSubmitting(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="space-y-5">
      <ErrorMessage>{error?.message}</ErrorMessage>
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        error={error?.fields.email}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        error={error?.fields.password}
      />
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Logging in…" : "Log in"}
      </Button>
    </form>
  );
}
