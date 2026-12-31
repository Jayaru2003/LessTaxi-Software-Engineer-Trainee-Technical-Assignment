"use client";

import { useState } from "react";
import { Button } from "./ui";

export default function CopyButton({ text, children }) {
  const [result, setResult] = useState(null); // "copied", "failed" or null

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult("copied");
    } catch {
      setResult("failed"); // not allowed, or the page is not on HTTPS
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="secondary" onClick={handleCopy}>
        {children}
      </Button>
      <span role="status" className="text-sm">
        {result === "copied" && "Copied"}
        {result === "failed" && "Could not copy. Select the text instead."}
      </span>
    </div>
  );
}
