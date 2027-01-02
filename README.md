# Mini HR & Attendance Management System

A web app where administrators manage employees and review attendance, and employees record their own
working hours.

**Status:** steps 1 to 6 of 7 (foundation, authentication, employee management, attendance, the
attendance report and polish) are in place. Deployment is still to do.

More detail on the architecture, database, API, business rules and testing is in [Docs](Docs/README.md).

## Requirements

- Node.js 22 or newer
- A MongoDB Atlas cluster (the free tier is enough)

## Setup

Install both apps:

```
cd server && npm install
cd ../client && npm install
```

Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env.local`, then
fill in the values:

| File | Variable | Purpose |
| --- | --- | --- |
| `server/.env` | `NODE_ENV` | `development` or `production` |
| `server/.env` | `PORT` | API port, default `5000` |
| `server/.env` | `BUSINESS_TIME_ZONE` | Decides which day a check-in belongs to, default `Asia/Colombo` |
| `server/.env` | `MONGODB_URI` | MongoDB Atlas connection string (required) |
| `server/.env` | `JWT_SECRET` | Signs login tokens, at least 32 characters (required) |
| `server/.env` | `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | First administrator account |
| `client/.env.local` | `API_URL` | Address of the API, default `http://localhost:5000` |

Then create the first administrator. Running this again changes nothing:

```
cd server && npm run seed:admin
```

## Run

Use two terminals:

```
cd server && npm run dev
```

```
cd client && npm run dev
```

Open http://localhost:3000. Log in with the administrator account from `server/.env`.

## Checks

```
cd server && npm test
cd client && npm run lint && npm run build
```

The database tests use separate `hr-attendance-test-*` databases on the server in `MONGODB_URI`. They
are skipped when it is not set.

## How login works

- Passwords are hashed with bcrypt. The API never returns the hash.
- Login sets a signed JWT in an httpOnly cookie that lasts 8 hours. Page scripts cannot read it.
- Every protected request loads the user again, so a deactivated account is locked out immediately.
- A user with a temporary password can only change it or log out. The API enforces this.
- Changing a password logs out the user's other devices.
- After 10 failed logins for one email from one address, further attempts are blocked for 15 minutes.
  The same limit applies to wrong current passwords when changing a password.
- Pages send security headers, including a Content Security Policy, and cannot be framed by other sites.

## How employee accounts work

- Only administrators can list, add, edit or deactivate employees. The API checks this on every route.
- Each employee gets the next ID (`EMP-0001`, `EMP-0002`, ...) from the server. IDs are never reused.
- Adding an employee or resetting a password shows a temporary password once. Only its hash is
  stored, so if it is lost, reset the password again.
- Deactivating an account logs the employee out immediately and keeps their records. After
  reactivation they log in again with the same password.
- **Make administrator** on an employee's profile gives them full administrator access with the same
  login. They leave the employee list and can no longer check in. Their attendance records stay in
  the database but are no longer shown. The employee must be active and checked out, and the app
  cannot undo it.

## How employee photos work

- An administrator can add, change or remove a photo on the employee's profile. Without one, the
  employee's initials are shown.
- The browser crops the photo to a square and shrinks it before sending it. This also removes hidden
  details such as the place where it was taken.
- The API accepts JPG, PNG and WebP images up to 1 MB and checks the content, not the file name. Only
  administrators and the employee in the photo can open it.
- Photos are stored in MongoDB, so no file storage is needed and they survive a redeploy.

## How attendance works

- Employees check in and out from their own page, as many times a day as they need. The server sets
  every time and takes the employee from the login, never from the request.
- Only one session can be open at a time. A unique database index enforces this, so a double click or
  a second device cannot check in twice.
- A session that crosses midnight belongs to the day of its check-in, in the business timezone.
- Each session counts in whole minutes. An open session counts as zero until check-out.
- A forgotten session stays open until the employee checks out, or an administrator corrects it.

## How required hours work

- An administrator sets the hours an employee should work per day on the employee's profile. The
  default is 8 hours.
- **Set required hours** on the employee list changes all employees at once, including deactivated
  ones. It replaces hours set for one person from the chosen date. Employees added later start at
  the default.
- Every change has a start date. It applies from that day on and replaces changes planned after it,
  so earlier days keep the hours that applied to them.
- The report and the employee's own history show overtime and missing hours for each attended day.
  Overtime today counts after check-out, but missing hours only once the day is over. Days with an
  open session are not compared yet.
- Nothing is required on Saturdays, Sundays and holidays, so all work on those days is overtime.

## How absences are counted

- A past weekday without a check-in is **approved leave** when an approved request covers it, and
  **unapproved leave** otherwise: nobody asked, or the request is still waiting or was declined.
- Weekends and holidays are never counted, and today only once it is over. Counting starts the day
  after the account was created and skips days on which it was deactivated.
- Absences are counted in days. They do not add missing hours.

## How the calendar works

- Administrators and employees see the same Sri Lankan holidays and festivals under **Calendar**.
  Administrators also see the time off of all employees, and employees see their own.
- The public holidays of 2026 and 2027 are built in, in `server/src/utils/sriLankanHolidays.js`.
  Later years have to be added there, or in the calendar, once they are published.
- Administrators can add and remove dates, for example when a festival moves with the sighting of
  the moon. A **holiday** is a day off. A **festival** is only shown and stays a working day.
- A change also applies to the overtime and absences of earlier days.

## How leave and days off work

- Employees ask for **leave** (up to 90 days) or a single **day off** under **Time off**, with a
  reason. Requests start today or later and cannot overlap another pending or approved one.
- Administrators approve or decline under **Time off** or in the conversation, with an optional note.
  They can withdraw an approval. The employee can cancel a request until it is decided.
- Numbers in the navigation show waiting requests to administrators and new decisions to employees.

## How messages work

- Each employee has one conversation, which all administrators share. Administrators start one from
  the employee's profile. Employees cannot open each other's conversations.
- Leave and day off requests appear in the conversation between the messages.
- An open conversation checks for new messages every 5 seconds. A message counts as read for all
  administrators once one of them opens it.

## How corrections work

- From the attendance report, an administrator can correct the times of a session or add a missing
  one. A reason is required, and the employee sees it next to the session.
- Every correction keeps the times it replaced, who made it and when. Nothing is overwritten.
- Times are entered in the business timezone. They cannot be in the future, last more than 24 hours
  or overlap another session of the same employee. A closed session cannot be reopened.

## How the attendance report works

- An administrator picks an employee under **Reports**, or opens the report from the employee's
  profile. Deactivated employees can still be chosen.
- **Daily**, **Monthly** and **Yearly** choose the period. A day or month lists every session with
  daily totals. A year shows one row per month, which opens that month.
- Employees have the same filter and see the same figures in their own history, because both use
  the same calculation.
