import Brand from "./Brand";

// Decoration only: a made-up working week, drawn like the attendance pages.
// Each bar is [start, width] as a percentage of the day.
const week = [
  [[33, 17], [54, 19]],
  [[36, 14], [53, 23]],
  [[32, 41]],
  [[38, 12], [54, 17]],
  [[34, 21]],
];

// Two-part layout for the login and change-password pages.
export default function AuthCard({ title, description, children }) {
  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col bg-plum px-6 py-5 text-white lg:p-12">
        <Brand />
        <div className="my-auto hidden lg:block">
          <p className="max-w-md font-display text-5xl leading-[1.08] font-semibold text-balance">
            Every working day, accounted for
          </p>
          <div aria-hidden className="mt-12 space-y-3">
            {week.map((bars, day) => (
              <div key={day} className="relative h-5 rounded-full bg-plum-deep">
                {bars.map(([left, width], index) => (
                  <span
                    key={left}
                    className={`absolute inset-y-0 rounded-full ${day === week.length - 1 && index === bars.length - 1 ? "bg-marigold" : "bg-lilac"}`}
                    style={{ left: `${left}%`, width: `${width}%` }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <main className="flex flex-1 justify-center px-6 py-12 lg:items-center">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-3xl font-semibold">{title}</h1>
          <p className="mt-1.5 mb-8 text-muted">{description}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
