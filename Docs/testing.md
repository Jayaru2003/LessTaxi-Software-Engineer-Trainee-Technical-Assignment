# Testing

## Run the tests

```
cd server
npm test
```

One file at a time:

```
node --test test/calendar.test.js
```

Checks of the client:

```
cd client
npm run lint
npm run build
```

The server tests need `MONGODB_URI` in `server/.env`. Without it, the tests that use a database are skipped.
Against MongoDB Atlas one file takes roughly half a minute to two minutes, mostly waiting for the network.

## How they work

- They use Node's own test runner and Supertest, which sends real HTTP requests to the Express app.
- They use a real database, because the unique indexes are part of what is tested.
- Each file has its own database named `hr-attendance-test-...`, so files can run at the same time. The
  application's own database is never touched.
- Every test starts with empty collections.

## What is covered

106 tests in 10 files:

| File | Tests | Covers |
| --- | --- | --- |
| `app.test.js` | 5 | Health check, unknown routes, malformed requests, hidden error details |
| `auth.test.js` | 13 | Login, cookies, temporary passwords, roles, rate limits |
| `employees.test.js` | 14 | Adding, editing, searching, deactivating, promoting, duplicate emails |
| `photos.test.js` | 6 | Image types, size limit, who can see a photo |
| `attendance.test.js` | 13 | Check-in and out, double clicks, midnight, history by day, month and year |
| `sessions.test.js` | 10 | Corrections, overlaps, impossible times |
| `reports.test.js` | 7 | Totals, and that the report matches the employee's history |
| `requiredHours.test.js` | 9 | Overtime, missing hours, changes from a date |
| `leaveRequests.test.js` | 18 | Requests, decisions, overlaps, messages, unread numbers |
| `calendar.test.js` | 11 | Holidays, weekend overtime, approved and unapproved leave |

Not automated: the pages themselves. Use the checklist below.

## Example

```js
test('all work on weekends and holidays is overtime', async () => {
  await work('2026-11-14', 4); // Saturday
  const body = await report({ month: '2026-11' });
  assert.equal(body.overtimeMinutes, 240);
});
```

(Shortened from `calendar.test.js`, where `work` and `report` are small helpers.)

When adding a test, copy the setup of a similar file, give `connectTestDatabase` a new name, and do not
depend on the day the test runs: today may be a weekend.

## Manual checklist

Use a development database, not real data.

| # | Do this | Expect |
| --- | --- | --- |
| 1 | Log in as an administrator | The employee list with today's date and a running clock |
| 2 | Add an employee | A temporary password, shown once |
| 3 | Log in as that employee | They must choose a new password first |
| 4 | Check in, then check out | The status changes and the session is listed |
| 5 | Check in from a second tab while checked in | A message that they are already checked in |
| 6 | Send a leave request | It is waiting, and the administrator sees a number at Time off |
| 7 | Approve it as administrator | The employee sees the decision, and both calendars show the leave |
| 8 | Add a holiday in the calendar | The employee sees it too |
| 9 | Add a missing session on a past Saturday | The report shows all of it as overtime |
| 10 | Open the report of a month with absences | Unapproved leave on weekdays only |
| 11 | Deactivate the employee | They are logged out at their next request |
| 12 | Open the pages on a phone | Nothing is cut off |

## Problems

| Problem | Cause |
| --- | --- |
| `Could not connect to any servers in your MongoDB Atlas cluster` | Your IP address is not allowed. Add it under **Network Access** in Atlas |
| `Missing environment variable ...` | `server/.env` is incomplete. Compare it with `.env.example` |
| Many tests are reported as cancelled | The database connection failed. See the first error |
