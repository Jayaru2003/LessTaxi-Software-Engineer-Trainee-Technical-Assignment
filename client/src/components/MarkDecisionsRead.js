"use client";

import { useEffect } from "react";
import { apiRequest } from "@/lib/api";
import { announceUnreadChange } from "@/lib/unread";

// Clears the number in the navigation once the employee sees their requests.
// `decisions` changes whenever there is a new decision on the page.
export default function MarkDecisionsRead({ decisions }) {
  useEffect(() => {
    apiRequest("/leave-requests/mine/read", { method: "POST" })
      .then(announceUnreadChange)
      .catch(() => {}); // tried again on the next visit
  }, [decisions]);
  return null;
}
