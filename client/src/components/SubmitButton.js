"use client";

import { useFormStatus } from "react-dom";
import { Button } from "./ui";

// For forms that open a page. Shows that the page is loading.
export default function SubmitButton({ children, ...props }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending ? "Loading…" : children}
    </Button>
  );
}
