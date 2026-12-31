// Small building blocks shared by every form.

export function Button({ variant = "primary", className = "", ...props }) {
  const colors = {
    primary: "bg-blue-900 text-white hover:bg-blue-800",
    secondary:
      "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100",
  };
  return (
    <button
      type="button"
      className={`min-h-11 rounded-md px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 disabled:cursor-not-allowed disabled:opacity-60 ${colors[variant]} ${className}`}
      {...props}
    />
  );
}

export function TextField({ label, name, hint, error, ...props }) {
  const noteId = `${name}-note`;
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        className={`mt-1 h-11 w-full rounded-md border bg-white px-3 text-base focus:outline-2 focus:outline-blue-900 ${error ? "border-red-600" : "border-slate-300"}`}
        {...props}
      />
      {note && (
        <p
          id={noteId}
          className={`mt-1 text-sm ${error ? "text-red-700" : "text-slate-600"}`}
        >
          {note}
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
      className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
    >
      {children}
    </p>
  );
}
