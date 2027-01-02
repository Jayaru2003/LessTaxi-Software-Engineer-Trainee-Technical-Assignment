# Architecture

## Overview

The system has three parts. The browser only ever talks to the Next.js app, which forwards `/api/*`
to the Express API. The API is the only part that talks to the database.

```mermaid
flowchart LR
  Browser["Browser"] -->|"pages and /api/*"| Next["Next.js app, port 3000"]
  Next -->|"forwards /api/*, reads data for pages"| Api["Express API, port 5000"]
  Api -->|"Mongoose"| Db[("MongoDB Atlas")]
```

| Part | Technology | Responsibility |
| --- | --- | --- |
| `client/` | Next.js 16, React 19, Tailwind CSS 4 | Pages, forms and navigation |
| `server/` | Node.js 22, Express 5, Zod 4 | Login, permissions, validation and all calculations |
| Database | MongoDB Atlas, Mongoose 9 | Storage, and unique indexes that prevent duplicates |

**Why one address for the browser?** The login cookie stays first-party even when the two apps are
hosted separately, and no cross-origin (CORS) setup is needed.

## Folders

```
client/src/
  app/            Pages. admin/ and employee/ are separate areas
  components/     Parts of pages. ui.js has the shared buttons, fields and so on
  lib/            API calls, login checks, dates and periods
server/
  scripts/        seed-admin.js creates the first administrator
  src/
    server.js     Connects to the database and starts listening
    app.js        Builds the Express app. Tests use it without a port
    config/       Environment variables and the database connection
    routes/       Addresses, and who may use them
    middleware/   Login, roles, validation, rate limits and errors
    validation/   Zod schemas for request bodies
    controllers/  What each endpoint does
    models/       Mongoose schemas and indexes
    utils/        Calculations: attendance, absences, holidays, dates, passwords
  test/           Automated tests
```

## How a request travels

```mermaid
flowchart LR
  Req["Request"] --> Route["Route"] --> Auth["requireAuth"] --> Role["requireRole"] --> Valid["validateBody"] --> Ctrl["Controller"] --> Model["Model"]
  Auth -.->|"401"| Err["errorHandler"]
  Role -.->|"403"| Err
  Valid -.->|"400"| Err
  Ctrl -.->|"404, 409"| Err
```

Every error leaves through `errorHandler`, so all errors have the same shape. Unexpected errors are
logged on the server and reach the browser only as a generic message.

### Example: an employee checks in

```mermaid
sequenceDiagram
  actor E as Employee
  participant N as Next.js
  participant A as Express API
  participant D as MongoDB
  E->>N: Clicks Check in
  N->>A: POST /api/attendance/check-in
  A->>D: Load the user of the login cookie
  A->>D: Insert an open session
  alt No open session
    D-->>A: Saved
    A-->>N: 201 with the session
    N-->>E: Page refreshes, Checked in since 09:00
  else Already checked in
    D-->>A: Refused by the unique index
    A-->>N: 409 ALREADY_CHECKED_IN
    N-->>E: Shows the message
  end
```

The server sets the time and takes the employee from the login. Anything the browser sends about
either is ignored.

## How pages get data

- **Reading:** pages are server components. `apiGet` in `client/src/lib/session.js` calls the API
  with the visitor's cookie, so a page arrives complete.
- **Changing:** forms and buttons are client components. `apiRequest` in `client/src/lib/api.js`
  calls `/api/...`, then the page refreshes its data.
- **Live parts:** an open conversation checks for new messages every 5 seconds, and the numbers in the
  navigation refresh every 30 seconds. The clock runs in the browser, in the business timezone.

## Pages

| Administrator | Employee |
| --- | --- |
| `/admin` employee list and clock | `/employee` check in and out, history |
| `/admin/employees/new`, `/[id]`, `/[id]/edit` | `/employee/calendar` |
| `/admin/employees/required-hours` | `/employee/requests` |
| `/admin/reports` attendance report | `/employee/messages` |
| `/admin/sessions/new`, `/[id]` corrections | |
| `/admin/calendar` holidays and leave | |
| `/admin/requests` leave decisions | |
| `/admin/messages`, `/[id]` | |

Everyone also has `/login` and `/change-password`.

## Security

| Risk | Protection |
| --- | --- |
| Stolen passwords | bcrypt hashes with cost 12. The API never returns a hash |
| Stolen tokens | The JWT is in an `httpOnly`, `sameSite=lax` cookie, HTTPS only in production, and lasts 8 hours |
| Old logins | Each token carries `tokenVersion`. Changing or resetting a password, or deactivating the account, makes older tokens invalid |
| Guessing passwords | 10 failures in 15 minutes, per email and address at login and per user when changing a password |
| Finding out who has an account | Unknown email and wrong password get the same answer, in about the same time |
| Acting as someone else | The role is checked by the API on every request. Page redirects are only for convenience |
| Bad input | Zod checks bodies and drops unknown fields such as `role` |
| Dangerous uploads | Photos are limited to 1 MB and recognised by their content, not their name |
| Scripts and framing | Helmet on the API, a Content Security Policy and `X-Frame-Options: DENY` on pages |

## Design decisions

| Decision | Reason |
| --- | --- |
| The database prevents duplicates with unique indexes | Two requests at the same moment cannot both pass, unlike a check in code |
| Work dates are stored as `YYYY-MM-DD` text | A day has no timezone, and text in this form sorts in date order |
| The report and the employee's history use one function | Both always show the same figures |
| Totals are calculated when they are read | A correction, approval or changed holiday is right everywhere at once |
| Required hours keep their start dates | Changing them does not alter the reports of earlier days |
| Holidays are a built-in list plus changes in the database | The calendar works at once, and administrators can still correct it |
| Photos are stored in MongoDB | No file storage is needed, and they survive a redeploy |
