# Database

MongoDB, used through Mongoose. The models are in `server/src/models/`.

```mermaid
erDiagram
  USER ||--o{ ATTENDANCE_SESSION : "works"
  USER ||--o{ LEAVE_REQUEST : "asks for"
  USER ||--o{ MESSAGE : "has a conversation of"
  USER ||--o| EMPLOYEE_PHOTO : "has"
  USER {
    ObjectId _id PK
    string employeeId UK
    string email UK
    string fullName
    string role
    boolean isActive
    array requiredHours
    array inactivePeriods
  }
  ATTENDANCE_SESSION {
    ObjectId _id PK
    ObjectId employee FK
    string workDate
    date checkInAt
    date checkOutAt
    string status
    array corrections
  }
  LEAVE_REQUEST {
    ObjectId _id PK
    ObjectId employee FK
    string kind
    string startDate
    string endDate
    string status
    ObjectId decidedBy FK
  }
  MESSAGE {
    ObjectId _id PK
    ObjectId employee FK
    ObjectId sender FK
    boolean fromAdmin
    string text
    boolean isRead
  }
  EMPLOYEE_PHOTO {
    ObjectId _id PK
    string contentType
    buffer data
  }
  HOLIDAY {
    ObjectId _id PK
    string date
    string name
    string kind
    boolean isRemoved
  }
  COUNTER {
    string _id PK
    number value
  }
```

`HOLIDAY` and `COUNTER` stand alone. MongoDB does not enforce the relationships; the API does.

Days such as `workDate` are `YYYY-MM-DD` text in the business timezone. Moments such as `checkInAt`
are dates in UTC. Collections marked with † also have `createdAt` and `updatedAt`.

## users †

Administrators and employees share this collection.

| Field | Type | Notes |
| --- | --- | --- |
| `employeeId` | String | Such as `EMP-0001`. Missing for administrators who never were employees |
| `fullName`, `email` | String | Required. The email is stored in lower case |
| `phone`, `department`, `designation` | String | Required by the form for employees |
| `role` | String | `admin` or `employee` |
| `passwordHash` | String | bcrypt. Left out of queries unless asked for |
| `mustChangePassword` | Boolean | True while the password is temporary |
| `tokenVersion` | Number | Increasing it logs the user out everywhere |
| `isActive` | Boolean | False while deactivated |
| `inactivePeriods` | Array | `{ fromDate, toDate }`. The last one has no `toDate` while deactivated |
| `requiredHours` | Array | `{ fromDate, minutesPerDay }`, oldest first. Each applies until the next. Empty means 8 hours |
| `photoUpdatedAt` | Date | Set while there is a photo |

## attendancesessions †

| Field | Type | Notes |
| --- | --- | --- |
| `employee` | ObjectId | The user |
| `workDate` | String | Day of the check-in, even when the session crosses midnight |
| `checkInAt`, `checkOutAt` | Date | `checkOutAt` is missing while the session is open |
| `status` | String | `open` or `closed` |
| `corrections` | Array | `{ correctedBy, correctedAt, reason, previous }`, oldest first, never removed. Without `previous`, an administrator added the whole session |

## leaverequests †

| Field | Type | Notes |
| --- | --- | --- |
| `employee` | ObjectId | The user |
| `kind` | String | `leave` for one or more days, `off` for a single day |
| `startDate`, `endDate` | String | Both days are included |
| `reason` | String | Up to 500 characters |
| `status` | String | `pending`, `approved`, `declined` or `cancelled` |
| `decidedBy`, `decidedAt`, `decisionNote` | | Set by the decision |
| `isDecisionUnread` | Boolean | True until the employee has seen the decision |

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> approved : administrator approves
  pending --> declined : administrator declines
  pending --> cancelled : employee cancels
  approved --> declined : approval withdrawn
```

## messages

| Field | Type | Notes |
| --- | --- | --- |
| `employee` | ObjectId | Whose conversation it is, whoever wrote the message |
| `sender` | ObjectId | Who wrote it |
| `fromAdmin` | Boolean | Stored, because the sender's role may change later |
| `text` | String | Up to 1000 characters |
| `isRead` | Boolean | Opened by the other side |
| `createdAt` | Date | |

## employeephotos

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | The ID of the user, so there is at most one each |
| `contentType`, `data` | String, Buffer | JPEG, PNG or WebP, up to 1 MB |

## holidays †

Only the **changes** made by administrators. The Sri Lankan holidays themselves are in
`server/src/utils/sriLankanHolidays.js`.

| Field | Type | Notes |
| --- | --- | --- |
| `date`, `name` | String | Together they identify a holiday |
| `kind` | String | `holiday` is a day off, `festival` is a working day |
| `isRemoved` | Boolean | True hides the built-in holiday with this date and name |

## counters

One document, `{ _id: "employeeId", value: 12 }`, holds the last employee number. IDs are never reused.

## Indexes

| Collection | Index | Purpose |
| --- | --- | --- |
| users | `email`, unique | One account per email |
| users | `employeeId`, unique, sparse | One number per employee |
| attendancesessions | `employee, workDate` | Fast history and reports |
| attendancesessions | `employee`, unique where `status` is `open` | Nobody can be checked in twice |
| leaverequests | `status, startDate` | Lists by status |
| leaverequests | `employee, startDate`, unique where pending or approved | A double click sends one request |
| messages | `employee, _id` descending | Reading a conversation in pages |
| messages | `isRead, fromAdmin, employee` | Counting unread messages |
| holidays | `date, name`, unique | No repeated holidays |

The server waits for the indexes before it starts accepting requests.

## Example documents

```json
{
  "_id": "6b38af0c958c056e9fd4aaf8",
  "employeeId": "EMP-0001",
  "fullName": "Nimal Perera",
  "email": "nimal@example.com",
  "role": "employee",
  "isActive": true,
  "requiredHours": [{ "fromDate": "2026-12-01", "minutesPerDay": 450 }],
  "inactivePeriods": []
}
```

```json
{
  "employee": "6b38af0c958c056e9fd4aaf8",
  "workDate": "2026-12-05",
  "checkInAt": "2026-12-05T03:30:00.000Z",
  "checkOutAt": "2026-12-05T07:30:00.000Z",
  "status": "closed",
  "corrections": []
}
```

The check-in above is 09:00 in Colombo, which is 03:30 UTC.
