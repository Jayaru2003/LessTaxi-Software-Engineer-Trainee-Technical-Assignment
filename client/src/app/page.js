import SystemStatus from "@/components/SystemStatus";

// Temporary home page. The login page replaces it in step 2 of PLAN.md.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4">
      <div>
        <h1 className="text-2xl font-semibold">HR &amp; Attendance</h1>
        <p className="mt-1 text-slate-600">
          Manage employees and record working hours.
        </p>
      </div>
      <SystemStatus />
    </main>
  );
}
