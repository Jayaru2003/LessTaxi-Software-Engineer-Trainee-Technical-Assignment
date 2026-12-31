"use client";

import { useEffect, useState } from "react";

const MESSAGES = {
  checking: "Checking the server…",
  ok: "The server and database are connected.",
  unavailable: "The server is running, but the database is not connected.",
  unreachable: "The server cannot be reached. Check that it is running.",
};

async function fetchStatus() {
  try {
    const response = await fetch("/api/health");
    const body = await response.json();
    return body.status in MESSAGES ? body.status : "unreachable";
  } catch {
    return "unreachable";
  }
}

export default function SystemStatus() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    fetchStatus().then(setStatus);
  }, []);

  return (
    <p
      role="status"
      className="rounded-lg border border-slate-200 bg-white p-4 text-sm"
    >
      {MESSAGES[status]}
    </p>
  );
}
