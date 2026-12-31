// The name with its mark: three working days drawn as bars. For plum backgrounds.
export default function Brand() {
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-lg font-semibold text-white">
      <svg viewBox="0 0 24 20" aria-hidden className="h-5 w-6">
        <rect x="0" y="0" width="15" height="5" rx="2.5" fill="#cbb9da" />
        <rect x="5" y="7.5" width="19" height="5" rx="2.5" fill="#f5b437" />
        <rect x="0" y="15" width="12" height="5" rx="2.5" fill="#cbb9da" />
      </svg>
      HR &amp; Attendance
    </span>
  );
}
