# Business rules

How the figures in the attendance report and the employee's own history are calculated. The code is in
`server/src/utils/` (`attendanceHistory.js`, `absences.js`, `holidays.js`, `requiredHours.js`).

## Worked time

- A session counts in whole minutes, rounded down. An open session counts as zero until check-out.
- A session belongs to the day of its check-in. Friday 22:00 to Saturday 02:00 is four hours on Friday.

## Is it a working day?

```mermaid
flowchart TD
  A["A day"] --> B{"Holiday in the calendar?"}
  B -->|"Yes"| Off["Day off, 0 hours required"]
  B -->|"No"| C{"Saturday or Sunday?"}
  C -->|"Yes"| Off
  C -->|"No"| Work["Working day, required hours apply"]
```

A **festival** added by an administrator does not make a day off.

## Overtime and missing hours

Balance = worked minutes − required minutes. Above zero is overtime, below zero is missing time.

| Day | Worked | Required | Result |
| --- | --- | --- | --- |
| Tuesday | 9h | 8h | 1h overtime |
| Wednesday | 7h | 8h | 1h missing |
| Saturday | 4h | 0h | 4h overtime |
| Poya day | 3h | 0h | 3h overtime |
| **Total** | **23h** | | **8h overtime and 1h missing** |

- Overtime and missing hours are added up separately: one does not cancel the other.
- A day with an open session is not compared yet.
- Missing hours for today count only once the day is over.
- The app counts overtime hours. It does not calculate pay.

## Approved and unapproved leave

For every working day without a check-in:

| Leave request for that day | Counts as |
| --- | --- |
| Approved | Approved leave |
| Waiting for a decision | Unapproved leave, until it is approved |
| Declined | Unapproved leave |
| Cancelled, or none | Unapproved leave |

These days are never counted:

- weekends and holidays,
- today and later days (approved leave does count for today),
- the day the account was created and every day before it,
- days on which the account was deactivated, including the first and last of them.

An employee who was deactivated before the app recorded the date has no absences until they are
reactivated. Days before that reactivation are then counted, since the app does not know them.

Leave is counted in days and does not add missing hours.

### Example

An approved request from Thursday 3 to Tuesday 8 December 2026 covers six days. It counts as **four** days
of approved leave, because 5 and 6 December are a weekend.

## Leave requests

- Requests start today or later and cover at most 90 days.
- A request cannot overlap another pending or approved one of the same employee.
- An employee can cancel only while the request is waiting. An administrator can withdraw an approval.

## Calendar

- The public holidays of 2026 and 2027 are built in. Later years must be added when they are published.
- The dates come from published lists, not from the gazette itself, so compare them with the gazette. Dates
  that depend on the moon, such as Ramazan, can change.
- A changed holiday also changes the overtime and absences of earlier days.

## Corrections

- Only administrators correct or add sessions, and always with a reason that the employee sees.
- The old times are kept. A session lasts at most 24 hours, cannot be in the future and cannot overlap
  another one.
