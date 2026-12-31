import CopyButton from "./CopyButton";

// Shows a new temporary password. The API returns it once, so it cannot be shown again.
export default function TemporaryPassword({ title, email, password }) {
  return (
    <div className="rounded-xl border border-green-300 bg-green-50 p-5">
      <div role="status">
        <p className="font-display text-lg font-semibold">{title}</p>
        <p className="mt-1 text-sm">
          Share these login details privately. The password is shown only now, and
          must be changed at the first login.
        </p>
        <dl className="mt-4 space-y-3">
          <div>
            <dt className="text-sm text-muted">Email</dt>
            <dd className="font-medium break-words">{email}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Temporary password</dt>
            <dd className="font-mono text-xl break-all select-all">{password}</dd>
          </div>
        </dl>
      </div>
      <div className="mt-4">
        <CopyButton text={`Email: ${email}\nTemporary password: ${password}`}>
          Copy login details
        </CopyButton>
      </div>
    </div>
  );
}
