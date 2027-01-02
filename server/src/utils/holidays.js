import { Holiday, HOLIDAY_KINDS } from '../models/Holiday.js';
import { SRI_LANKAN_HOLIDAYS } from './sriLankanHolidays.js';

const keyOf = ({ date, name }) => `${date} ${name}`;

export function isBuiltIn(holiday) {
  return SRI_LANKAN_HOLIDAYS.some((builtIn) => keyOf(builtIn) === keyOf(holiday));
}

// Holidays and festivals in a day, month or year such as "2026-12", in date order:
// the built-in list with the changes made by administrators.
export async function findHolidays(period) {
  const changes = await Holiday.find({ date: { $gte: period, $lte: `${period}-99` } });
  const holidays = new Map(
    SRI_LANKAN_HOLIDAYS.filter(({ date }) => date.startsWith(period)).map((holiday) => [
      keyOf(holiday),
      { ...holiday, kind: HOLIDAY_KINDS.HOLIDAY },
    ]),
  );
  for (const change of changes) {
    const { date, name, kind, isRemoved } = change;
    if (isRemoved) holidays.delete(keyOf(change));
    else holidays.set(keyOf(change), { date, name, kind });
  }
  return [...holidays.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

// Why nobody has to work on a day: the name of the holiday or "Weekend". Null on a
// working day. `holidays` comes from findHolidays and must include the day.
export function dayOffReason(date, holidays) {
  const names = holidays
    .filter((holiday) => holiday.date === date && holiday.kind === HOLIDAY_KINDS.HOLIDAY)
    .map(({ name }) => name);
  if (names.length > 0) return names.join(', ');
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return weekday === 0 || weekday === 6 ? 'Weekend' : null;
}
