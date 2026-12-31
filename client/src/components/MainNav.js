"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LinkLabel from "./LinkLabel";

export default function MainNav() {
  const pathname = usePathname();
  const onReports = ["/admin/reports", "/admin/sessions"].some((path) =>
    pathname.startsWith(path),
  );
  const links = [
    { href: "/admin", label: "Employees", isCurrent: !onReports },
    { href: "/admin/reports", label: "Reports", isCurrent: onReports },
  ];
  return (
    <nav
      aria-label="Main"
      className="flex gap-1 max-sm:order-last max-sm:w-full max-sm:pb-2 sm:mr-auto"
    >
      {links.map(({ href, label, isCurrent }) => (
        <Link
          key={href}
          href={href}
          aria-current={isCurrent ? "true" : undefined}
          className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors max-sm:flex-1 ${isCurrent ? "bg-plum-deep text-white" : "text-lilac hover:text-white"}`}
        >
          <LinkLabel>{label}</LinkLabel>
        </Link>
      ))}
    </nav>
  );
}
