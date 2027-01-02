# API

Base address: `/api`, on port 5000 directly or through the Next.js app on port 3000. Bodies and replies are
JSON unless noted.

## Login and access

`POST /api/auth/login` sets an `httpOnly` cookie named `token`. Send it with every other request.

| Access | Meaning |
| --- | --- |
| Public | No login |
| Logged in | Anyone, even with a temporary password |
| Any role | Anyone who has replaced their temporary password |
| Employee, Admin | Only that role, without a temporary password |
| Self or admin | The employee with this `:id`, or an administrator |

## Errors

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the highlighted fields.",
    "details": { "email": "Enter a valid email address." }
  }
}
```

`details` maps fields to messages and is missing when no field is to blame.

| Status | Codes |
| --- | --- |
| 400 | `VALIDATION_ERROR`, `INVALID_JSON`, `BAD_REQUEST`, `WRONG_PASSWORD`, `NOTHING_CHANGED`, `INVALID_IMAGE` |
| 401 | `NOT_AUTHENTICATED`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN`, `PASSWORD_CHANGE_REQUIRED`, `ACCOUNT_DEACTIVATED` |
| 404 | `NOT_FOUND`, `EMPLOYEE_NOT_FOUND`, `SESSION_NOT_FOUND`, `REQUEST_NOT_FOUND`, `PHOTO_NOT_FOUND`, `HOLIDAY_NOT_FOUND` |
| 409 | `EMAIL_TAKEN`, `EMPLOYEE_DEACTIVATED`, `EMPLOYEE_CHECKED_IN`, `ALREADY_CHECKED_IN`, `NOT_CHECKED_IN`, `SESSION_OVERLAP`, `SESSION_CHANGED`, `REQUEST_OVERLAP`, `REQUEST_CHANGED`, `HOLIDAY_EXISTS` |
| 413 | `BODY_TOO_LARGE` |
| 429 | `TOO_MANY_ATTEMPTS` |
| 500 | `INTERNAL_ERROR` |

## Endpoints

### Health

| Method | Address | Access | Does |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | 200 when the database is connected, otherwise 503 |

### Authentication

| Method | Address | Access | Does |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Public | Logs in. Body: `email`, `password` |
| POST | `/api/auth/logout` | Public | Clears the cookie. 204 |
| GET | `/api/auth/me` | Logged in | The current user |
| POST | `/api/auth/change-password` | Logged in | Body: `currentPassword`, `newPassword` |

A new password has at least 8 characters with a letter and a number. Login replies with:

```json
{
  "user": {
    "id": "6b38af0c958c056e9fd4aaf8",
    "employeeId": "EMP-0001",
    "fullName": "Nimal Perera",
    "email": "nimal@example.com",
    "phone": "077 123 4567",
    "department": "IT",
    "designation": "Engineer",
    "role": "employee",
    "isActive": true,
    "mustChangePassword": false,
    "photoVersion": null
  }
}
```

### Employees

| Method | Address | Access | Does |
| --- | --- | --- | --- |
| GET | `/api/employees` | Admin | All employees. `?search=` looks in ID, name, email, phone, department and designation |
| POST | `/api/employees` | Admin | Adds one. Body: `fullName`, `email`, `phone`, `department`, `designation`. The reply has `temporaryPassword`, shown only once |
| GET | `/api/employees/:id` | Admin | One employee with their required hours |
| PATCH | `/api/employees/:id` | Admin | Changes any of the fields above |
| PATCH | `/api/employees/:id/status` | Admin | Body: `isActive` |
| POST | `/api/employees/:id/reset-password` | Admin | Gives a new `temporaryPassword` |
| POST | `/api/employees/:id/promote` | Admin | Makes the employee an administrator. Cannot be undone in the app |
| PUT | `/api/employees/:id/required-hours` | Admin | Body: `hoursPerDay` (0.25 to 24, in steps of 0.25), `fromDate` |
| GET | `/api/employees/required-hours` | Admin | How many employees have which hours today |
| PUT | `/api/employees/required-hours` | Admin | The same body, for all employees |
| GET | `/api/employees/:id/photo` | Self or admin | The image itself |
| PUT | `/api/employees/:id/photo` | Admin | The body is the image: JPEG, PNG or WebP, up to 1 MB |
| DELETE | `/api/employees/:id/photo` | Admin | Removes the photo |

### Attendance

| Method | Address | Access | Does |
| --- | --- | --- | --- |
| POST | `/api/attendance/check-in` | Employee | Starts a session now. No body. 201 |
| POST | `/api/attendance/check-out` | Employee | Ends the open session now. No body |
| GET | `/api/attendance/today` | Employee | Today's sessions, the open session, required minutes and `dayOff` |
| GET | `/api/attendance/history` | Employee | Own history. Choose one of `?day=2026-12-05`, `?month=2026-12` or `?year=2026`. The default is this month |

Check-in replies with:

```json
{
  "session": {
    "id": "6b38b1f2958c056e9fd4ab01",
    "workDate": "2026-12-01",
    "checkInAt": "2026-12-01T03:30:00.000Z",
    "checkOutAt": null,
    "status": "open",
    "workedMinutes": 0,
    "correctionReason": null
  }
}
```

### Reports

| Method | Address | Access | Does |
| --- | --- | --- | --- |
| GET | `/api/reports/attendance` | Admin | `?employeeId=` and the same `day`, `month` or `year` as the history |

The reply is the same as the employee's history, with `employee` added. Shortened:

```json
{
  "period": "month",
  "value": "2026-12",
  "today": "2027-01-02",
  "timeZone": "Asia/Colombo",
  "workedMinutes": 1860,
  "overtimeMinutes": 480,
  "missingMinutes": 60,
  "approvedLeaveDays": 4,
  "unapprovedLeaveDays": 14,
  "days": [
    {
      "date": "2026-12-05",
      "dayOff": "Weekend",
      "workedMinutes": 240,
      "requiredMinutes": 0,
      "balanceMinutes": 240,
      "sessions": []
    }
  ],
  "absences": [
    { "date": "2026-12-10", "isApproved": false, "requestStatus": "pending" },
    { "date": "2026-12-03", "isApproved": true, "requestStatus": "approved" }
  ]
}
```

- `days` are the attended days, latest first. `sessions` is left empty here to save space.
- `balanceMinutes`: above zero is overtime, below zero is missing, `null` is not known yet.
- `dayOff`: `"Weekend"`, the name of the holiday, or `null` on a working day.
- `absences` are the working days without a check-in, latest first.

### Sessions (corrections)

| Method | Address | Access | Does |
| --- | --- | --- | --- |
| POST | `/api/sessions` | Admin | Adds a missing session. Body: `employeeId`, `checkInAt`, `checkOutAt`, `reason` |
| GET | `/api/sessions/:id` | Admin | One session with all its corrections |
| PATCH | `/api/sessions/:id` | Admin | Body: `checkInAt`, `checkOutAt`, `reason`. `checkOutAt` may be `""` while the session is open |

Times are on the clock of the business timezone, without an offset:

```json
{
  "employeeId": "6b38af0c958c056e9fd4aaf8",
  "checkInAt": "2026-12-05T09:00",
  "checkOutAt": "2026-12-05T13:00",
  "reason": "Forgot to check in"
}
```

### Leave requests

| Method | Address | Access | Does |
| --- | --- | --- | --- |
| POST | `/api/leave-requests` | Employee | Asks for time off. 201 |
| GET | `/api/leave-requests/mine` | Employee | Own requests, latest first |
| POST | `/api/leave-requests/mine/read` | Employee | Marks decisions as seen. 204 |
| POST | `/api/leave-requests/:id/cancel` | Employee | Cancels an own request that is waiting |
| GET | `/api/leave-requests` | Admin | Everyone's. `?status=` is `pending`, `approved`, `declined` or `cancelled` |
| PATCH | `/api/leave-requests/:id` | Admin | Decides. Body: `status` (`approved` or `declined`), optional `note` |

```json
{ "kind": "leave", "startDate": "2027-01-18", "endDate": "2027-01-20", "reason": "Family visit" }
```

With `"kind": "off"`, for a single day, leave out `endDate`.

### Conversations

The `:id` is the employee the conversation belongs to.

| Method | Address | Access | Does |
| --- | --- | --- | --- |
| GET | `/api/conversations` | Admin | All conversations with their last message |
| GET | `/api/conversations/unread` | Any role | `{ "messages": 1, "requests": 2 }` for the navigation |
| GET | `/api/conversations/:id` | Self or admin | The latest 50 messages and all requests. `?before=<message id>` gives earlier ones |
| POST | `/api/conversations/:id/messages` | Self or admin | Body: `text`, up to 1000 characters. 201 |
| POST | `/api/conversations/:id/read` | Self or admin | Marks the other side's messages as read. 204 |

### Calendar

| Method | Address | Access | Does |
| --- | --- | --- | --- |
| GET | `/api/calendar` | Any role | Holidays and leave of `?month=2027-01`, by default this month. Employees get only their own leave |
| POST | `/api/calendar/holidays` | Admin | Body: `date`, `name`, `kind` (`holiday` or `festival`). 201 |
| DELETE | `/api/calendar/holidays` | Admin | `?date=2027-01-15&name=Tamil%20Thai%20Pongal%20Day`. 204 |

```json
{
  "month": "2027-01",
  "today": "2027-01-02",
  "timeZone": "Asia/Colombo",
  "hasHolidayList": true,
  "holidays": [
    { "date": "2027-01-15", "name": "Tamil Thai Pongal Day", "kind": "holiday" }
  ],
  "leave": [
    {
      "id": "6b38b2c4958c056e9fd4ab10",
      "kind": "leave",
      "status": "approved",
      "startDate": "2027-01-14",
      "endDate": "2027-01-18",
      "employeeName": "Nimal Perera"
    }
  ]
}
```

`hasHolidayList` is false for years whose Sri Lankan holidays are not built in.

## Try it with curl

```
curl -c cookies.txt -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"<your password>"}' \
  http://localhost:5000/api/auth/login

curl -b cookies.txt "http://localhost:5000/api/calendar?month=2027-01"
```

`cookies.txt` holds a working login. Delete it afterwards and never commit it.
