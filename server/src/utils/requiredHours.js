// Used until an administrator sets the hours of an employee.
export const DEFAULT_REQUIRED_MINUTES = 8 * 60;

// The minutes an employee is expected to work on a day such as "2026-12-31".
export function requiredMinutesOn(employee, date) {
  const entry = employee.requiredHours.findLast(({ fromDate }) => fromDate <= date);
  return entry?.minutesPerDay ?? DEFAULT_REQUIRED_MINUTES;
}

// For the employee's profile. `changes` is oldest first and may include later days.
export function requiredHoursSummary(employee, today) {
  return {
    today,
    minutesPerDay: requiredMinutesOn(employee, today),
    changes: employee.requiredHours.map(({ fromDate, minutesPerDay }) => ({
      fromDate,
      minutesPerDay,
    })),
  };
}

// A database update that applies new hours from a day onwards, replacing any
// change planned after it. It runs in one atomic step per employee, so two
// simultaneous changes cannot mix. Use with the `updatePipeline` option.
export function requiredHoursUpdate({ fromDate, hoursPerDay }) {
  const earlier = {
    $filter: {
      input: { $ifNull: ['$requiredHours', []] },
      cond: { $lt: ['$$this.fromDate', fromDate] },
    },
  };
  const added = [{ fromDate, minutesPerDay: hoursPerDay * 60 }];
  return [{ $set: { requiredHours: { $concatArrays: [earlier, added] } } }];
}
