"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import LogoutButton from "./LogoutButton";
import { Avatar, Chevron } from "./ui";

// The person's name, opening their account actions.
export default function UserMenu({ user }) {
  const [isOpen, setIsOpen] = useState(false);
  const container = useRef(null);
  const toggle = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    function closeFromOutside(event) {
      if (!container.current.contains(event.target)) setIsOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      toggle.current.focus();
    }
    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("focusin", closeFromOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("focusin", closeFromOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div ref={container} className="relative min-w-0">
      <button
        ref={toggle}
        type="button"
        aria-expanded={isOpen}
        aria-controls="account-menu"
        onClick={() => setIsOpen(!isOpen)}
        className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium hover:bg-plum-deep sm:max-w-60"
      >
        <Avatar employee={user} className="size-8 text-xs" />
        {/* On phones there is only room for the photo or initials. */}
        <span className="truncate max-sm:sr-only">{user.fullName}</span>
        <Chevron direction="down" />
      </button>
      <div
        id="account-menu"
        hidden={!isOpen}
        className="absolute right-0 z-20 mt-2 w-64 rounded-xl bg-white p-4 text-ink shadow-xl shadow-plum-deep/25"
      >
        <div className="flex items-center gap-3">
          <Avatar employee={user} className="size-12" />
          <div className="min-w-0">
            <p className="font-semibold break-words">{user.fullName}</p>
            <p className="text-sm text-muted">
              {user.role === "admin" ? "Administrator" : "Employee"}
            </p>
          </div>
        </div>
        <Link
          href="/change-password"
          className="mt-3 mb-2 flex min-h-11 items-center text-sm font-medium text-plum outline-plum! hover:underline"
        >
          Change password
        </Link>
        <LogoutButton className="w-full outline-plum!" />
      </div>
    </div>
  );
}
