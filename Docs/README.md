# Documentation

Mini HR & Attendance Management System: administrators manage employees and review attendance, and
employees record their own working hours and ask for time off.

| Document | What it explains |
| --- | --- |
| [Architecture](architecture.md) | The parts of the system, how a request travels through them, and the security design |
| [Database](database.md) | Every collection, its fields, indexes and relationships |
| [API](api.md) | Every endpoint, with request and response examples and error codes |
| [Business rules](business-rules.md) | How hours, overtime, leave and holidays are calculated, with worked examples |
| [Testing](testing.md) | How to run the tests, what they cover, and a manual checklist |

To install and run the project, see the [main README](../README.md).

## Words used in these documents

| Word | Meaning |
| --- | --- |
| Administrator | Manages employees, reports, leave and holidays. Role `admin` |
| Employee | Records attendance and asks for time off. Role `employee` |
| Session | One check-in with its check-out. A day can have several |
| Work date | The day a session belongs to: the day of its check-in in the business timezone |
| Required hours | What an employee should work on a working day, 8 hours unless changed |
| Day off | A weekend or a holiday: nothing is required |
| Business timezone | `Asia/Colombo` unless `BUSINESS_TIME_ZONE` says otherwise |
