"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui";

export default function ErrorPage({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 px-4">
      <h1 className="text-xl font-semibold">This page could not be loaded</h1>
      <p className="text-slate-600">
        The server may be starting up or unavailable. Wait a moment, then try
        again.
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
