"use client";

import { useEffect } from "react";
import MessagePage from "@/components/MessagePage";
import { Button } from "@/components/ui";

export default function ErrorPage({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <MessagePage
      title="This page could not be loaded"
      action={
        <Button variant="marigold" onClick={() => retry()}>
          Try again
        </Button>
      }
    >
      The server may be starting up or unavailable. Wait a moment, then try again.
    </MessagePage>
  );
}
