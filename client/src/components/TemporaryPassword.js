// Shows a new temporary password. The API returns it once, so it cannot be shown again.
export default function TemporaryPassword({ title, email, password }) {
  return (
    <div
      role="status"
      className="rounded-lg border border-green-300 bg-green-50 p-4"
    >
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm text-slate-700">
        Share these login details privately. The password is shown only now, and
        must be changed at the first login.
      </p>
      <dl className="mt-3 space-y-2">
        <div>
          <dt className="text-sm text-slate-600">Email</dt>
          <dd className="break-words">{email}</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-600">Temporary password</dt>
          <dd className="font-mono text-lg select-all">{password}</dd>
        </div>
      </dl>
    </div>
  );
}
