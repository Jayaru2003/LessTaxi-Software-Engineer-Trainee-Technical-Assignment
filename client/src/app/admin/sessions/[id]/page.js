import AppShell from "@/components/AppShell";
import SessionForm from "@/components/SessionForm";
import { PageHeader } from "@/components/ui";
import { formatDateTime } from "@/lib/dates";
import { reportPath } from "@/lib/routes";
import { apiGet, requireUser } from "@/lib/session";

export const metadata = { title: "Correct session | HR & Attendance" };

export default async function CorrectSessionPage({ params }) {
  const user = await requireUser("admin");
  const { id } = await params;
  const { session, employee, corrections, timeZone } = await apiGet(
    `/sessions/${encodeURIComponent(id)}`,
  );
  const backHref = reportPath(employee.id, session.workDate.slice(0, 7));

  return (
    <AppShell user={user}>
      <PageHeader
        title="Correct session"
        description={`${employee.fullName}, ${employee.employeeId}`}
        back={{ href: backHref, label: "Attendance report" }}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <SessionForm
          employee={employee}
          session={session}
          timeZone={timeZone}
          backHref={backHref}
        />
        <section
          aria-labelledby="corrections-heading"
          className="rounded-xl border border-line bg-white p-6"
        >
          <h2
            id="corrections-heading"
            className="font-display text-xl font-semibold"
          >
            Earlier corrections
          </h2>
          {corrections.length === 0 ? (
            <p className="mt-2 text-muted">
              None. These are the times recorded at check-in and check-out.
            </p>
          ) : (
            <ol className="mt-3 divide-y divide-line">
              {corrections.toReversed().map((correction) => (
                <Correction
                  key={correction.correctedAt}
                  correction={correction}
                  timeZone={timeZone}
                />
              ))}
            </ol>
          )}
        </section>
      </div>
    </AppShell>
  );
}

function Correction({ correction, timeZone }) {
  const { correctedBy, correctedAt, reason, previous } = correction;
  return (
    <li className="py-4 last:pb-0">
      <p className="font-semibold break-words">{reason}</p>
      <p className="text-sm break-words text-muted">
        {correctedBy ?? "A former administrator"},{" "}
        {formatDateTime(correctedAt, timeZone)}
      </p>
      {previous ? (
        <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 text-sm tabular-nums">
          <dt className="text-muted">Check-in was</dt>
          <dd>{formatDateTime(previous.checkInAt, timeZone)}</dd>
          <dt className="text-muted">Check-out was</dt>
          <dd>
            {previous.checkOutAt
              ? formatDateTime(previous.checkOutAt, timeZone)
              : "Not recorded"}
          </dd>
        </dl>
      ) : (
        <p className="mt-2 text-sm">Session added by the administrator.</p>
      )}
    </li>
  );
}
