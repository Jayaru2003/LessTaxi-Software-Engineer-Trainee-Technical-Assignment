// Centred layout for the login and change-password pages.
export default function AuthCard({ title, description, children }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-8">
      <p className="mb-6 text-lg font-semibold text-blue-900">
        HR &amp; Attendance
      </p>
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">{description}</p>
        {children}
      </div>
    </main>
  );
}
