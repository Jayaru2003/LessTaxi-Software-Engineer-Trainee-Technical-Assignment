# Mini HR & Attendance Management System

A web app where administrators manage employees and review attendance, and employees record their own
working hours. See [PLAN.md](PLAN.md) for the design and progress.

**Status:** step 1 of 7 (foundation) is in place. Login and the HR features are not built yet.

## Requirements

- Node.js 20.9 or newer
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
| `server/.env` | `MONGODB_URI` | MongoDB Atlas connection string (required) |
| `client/.env.local` | `API_URL` | Address of the API, default `http://localhost:5000` |

## Run

Use two terminals:

```
cd server && npm run dev
```

```
cd client && npm run dev
```

Open http://localhost:3000. The page shows whether the server and database are connected.

## Checks

```
cd server && npm test
cd client && npm run lint && npm run build
```
