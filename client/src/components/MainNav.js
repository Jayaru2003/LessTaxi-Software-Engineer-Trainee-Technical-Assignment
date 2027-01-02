"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { onUnreadChange } from "@/lib/unread";
import LinkLabel from "./LinkLabel";

const REFRESH_MS = 30_000;

// `count` names the number shown next to a link.
const linksByRole = {
  admin: [
    { href: "/admin", label: "Employees" },
    {
      href: "/admin/reports",
      label: "Reports",
      paths: ["/admin/reports", "/admin/sessions"],
    },
    { href: "/admin/calendar", label: "Calendar" },
    { href: "/admin/requests", label: "Time off", count: "requests" },
    { href: "/admin/messages", label: "Messages", count: "messages" },
  ],
  employee: [
    { href: "/employee", label: "Attendance" },
    { href: "/employee/calendar", label: "Calendar" },
    { href: "/employee/requests", label: "Time off", count: "requests" },
    { href: "/employee/messages", label: "Messages", count: "messages" },
  ],
};

export default function MainNav({ role }) {
  const pathname = usePathname();
  const counts = useUnreadCounts();
  const [home, ...others] = linksByRole[role];
  const current =
    others.find(({ href, paths = [href] }) =>
      paths.some((path) => pathname.startsWith(path)),
    ) ?? home;

  return (
    <nav
      aria-label="Main"
      className="flex gap-1 max-sm:order-last max-sm:flex-wrap max-sm:gap-0 max-sm:w-full max-sm:pb-2 sm:mr-auto"
    >
      {[home, ...others].map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={link === current ? "true" : undefined}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-1 text-sm font-medium transition-colors max-sm:flex-auto max-sm:text-[0.8125rem] sm:px-3 md:px-4 ${link === current ? "bg-plum-deep text-white" : "text-lilac hover:text-white"}`}
        >
          <LinkLabel>{link.label}</LinkLabel>
          <CountBadge count={counts[link.count]} />
        </Link>
      ))}
    </nav>
  );
}

// How many messages and requests are waiting for this person.
function useUnreadCounts() {
  const [counts, setCounts] = useState({});

  useEffect(() => {
    let isCurrent = true;
    async function load() {
      if (document.hidden) return;
      try {
        const latest = await apiRequest("/conversations/unread");
        if (isCurrent) setCounts(latest);
      } catch {
        // Only a hint: the pages themselves report problems.
      }
    }
    load();
    const timer = setInterval(load, REFRESH_MS);
    const stopListening = onUnreadChange(load);
    document.addEventListener("visibilitychange", load);
    return () => {
      isCurrent = false;
      clearInterval(timer);
      stopListening();
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  return counts;
}

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-marigold px-1 text-xs font-semibold text-plum-deep tabular-nums">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> new</span>
    </span>
  );
}
