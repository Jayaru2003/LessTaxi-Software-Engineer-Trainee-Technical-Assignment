import Image from "next/image";
import Link from "next/link";
import { photoPath } from "@/lib/routes";
import LinkLabel from "./LinkLabel";

// Small building blocks shared by every page.

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

const buttonColors = {
  primary: "bg-plum text-white enabled:hover:bg-plum-light",
  secondary:
    "border border-line bg-white text-ink enabled:hover:border-lilac enabled:hover:bg-canvas",
  danger: "bg-red-700 text-white enabled:hover:bg-red-800",
  marigold: "bg-marigold text-plum-deep enabled:hover:bg-marigold-light",
};

// Links are never :enabled, so they need their own hover colours.
const linkColors = {
  primary: "bg-plum text-white hover:bg-plum-light",
  secondary:
    "border border-line bg-white text-ink hover:border-lilac hover:bg-canvas",
  marigold: "bg-marigold text-plum-deep hover:bg-marigold-light",
};

export const inputClass =
  "h-11 w-full rounded-lg border bg-white px-3 text-base placeholder:text-muted focus:outline-2 focus:outline-offset-0 focus:outline-plum";

export function Button({ variant = "primary", className = "", ...props }) {
  return (
    <button
      type="button"
      className={`${buttonBase} ${buttonColors[variant]} ${className}`}
      {...props}
    />
  );
}

// A link that looks like a button, for moving to another page.
export function ButtonLink({
  variant = "primary",
  className = "",
  children,
  ...props
}) {
  return (
    <Link
      className={`${buttonBase} ${linkColors[variant]} ${className}`}
      {...props}
    >
      <LinkLabel>{children}</LinkLabel>
    </Link>
  );
}

export function BackLink({ href, children }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-plum underline-offset-4 hover:underline"
    >
      <Chevron direction="left" />
      {children}
    </Link>
  );
}

const chevronPaths = {
  left: "M10 3.5 5.5 8l4.5 4.5",
  right: "M6 3.5 10.5 8 6 12.5",
  down: "M3.5 6 8 10.5 12.5 6",
};

export function Chevron({ direction }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden
      className="size-4 shrink-0 fill-none stroke-current stroke-2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={chevronPaths[direction]} />
    </svg>
  );
}

// Page title with its actions, and an optional way back above it.
export function PageHeader({ title, description, back, children }) {
  return (
    <div className="mb-6">
      {back && <BackLink href={back.href}>{back.label}</BackLink>}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-semibold break-words">
            {title}
          </h1>
          {description && <p className="mt-1 text-muted">{description}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="rounded-xl border border-dashed border-lilac px-6 py-12 text-center">
      <p className="font-display text-xl font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-muted">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// The photo of an employee, or the initials of their first and last name.
// It has no text of its own, because the name is always shown nearby.
export function Avatar({ employee, className = "size-10 text-sm" }) {
  if (employee.photoVersion) {
    return (
      <Image
        // Next.js cannot resize it: the photo is only sent to a logged-in browser.
        unoptimized
        src={photoPath(employee)}
        alt=""
        width={400}
        height={400}
        className={`shrink-0 rounded-full bg-track object-cover ${className}`}
      />
    );
  }

  const words = employee.fullName.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ""]
    .map((word) => [...word][0] ?? "")
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-track font-semibold text-plum ${className}`}
    >
      {initials}
    </span>
  );
}

export function StatusBadge({ isActive }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-medium ${isActive ? "text-green-800" : "text-muted"}`}
    >
      <span
        aria-hidden
        className={`size-2 rounded-full ${isActive ? "bg-green-600" : "border-2 border-field"}`}
      />
      {isActive ? "Active" : "Deactivated"}
    </span>
  );
}

// Pass `id` when the same field can be on a page more than once.
export function TextField({
  label,
  name,
  id = name,
  hint,
  error,
  action,
  ...props
}) {
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? noteId : undefined}
          className={`${inputClass} ${action ? "pr-16" : ""} ${error ? "border-red-600" : "border-field"}`}
          {...props}
        />
        {action}
      </div>
      {note && (
        <p
          id={noteId}
          className={`mt-1.5 text-sm ${error ? "text-red-700" : "text-muted"}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}

export function TextArea({ label, name, error, ...props }) {
  const noteId = `${name}-note`;
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-semibold">
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? noteId : undefined}
        className={`${inputClass} mt-1.5 h-auto! py-2 ${error ? "border-red-600" : "border-field"}`}
        {...props}
      />
      {error && (
        <p id={noteId} className="mt-1.5 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function ErrorMessage({ children }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
    >
      {children}
    </p>
  );
}
