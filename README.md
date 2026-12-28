# PulseOps — Real-Time Incident Management System

PulseOps is a full-stack incident management application for reporting, assigning, tracking, and resolving operational incidents. It includes role-based access, a live dashboard, activity history, notifications, and automatic escalation checks.

## Features

- JWT authentication with Admin, Team Lead, and Engineer roles
- Incident creation, filtering, assignment, status changes, and severity levels
- Live updates using Socket.IO
- Incident comments and activity timeline
- In-app notifications
- Background escalation checks for overdue incidents
- Dashboard analytics and workload overview
- SQLite database for easy local setup

## Tech stack

**Frontend:** React, Vite, React Router, Socket.IO Client, Recharts, Lucide  
**Backend:** Node.js, Express, SQLite (`better-sqlite3`), JWT, bcrypt, Socket.IO

## Requirements

- Node.js 20 or later
- npm

## Run locally

1. Extract the ZIP and open the `PulseOps` folder in VS Code.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in the project root by copying `.env.example`. Change `JWT_SECRET` to a long random value.
4. Start frontend and backend:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:5173`.

The backend runs at `http://localhost:5000`.

## Demo accounts

The database seeds these accounts on first startup:

| Role | Email | Password |
|---|---|---|
| Admin | admin@pulseops.dev | Admin@123 |
| Team Lead | lead@pulseops.dev | Lead@123 |
| Engineer | engineer@pulseops.dev | Engineer@123 |

Change these credentials and the JWT secret before deploying or using real data.

## Project structure

```text
PulseOps/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   └── package.json
├── server/
│   ├── src/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── database.js
│   │   └── index.js
│   └── package.json
├── .env.example
└── package.json
```

## Main API endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| GET | `/api/users` | List users |
| GET | `/api/incidents` | List/filter incidents |
| POST | `/api/incidents` | Create incident |
| GET | `/api/incidents/:id` | Incident details |
| PATCH | `/api/incidents/:id` | Update incident |
| POST | `/api/incidents/:id/comments` | Add comment |
| GET | `/api/notifications` | User notifications |
| PATCH | `/api/notifications/:id/read` | Mark notification read |
| GET | `/api/analytics` | Dashboard metrics |

## Real-time events

The server emits `incident:created`, `incident:updated`, `incident:assigned`, `incident:escalated`, and `notification:new` events to connected clients.

## Notes

- SQLite is used to make the project simple to run locally without configuring a database server. It can later be migrated to PostgreSQL.
- Escalation runs periodically in the backend and records an escalation when an open incident passes its response deadline.
- This is a portfolio/demo application, not a hardened production incident-response service. Before production use, add stronger validation, rate limiting, password reset, audit retention policies, robust job scheduling, and deployment secrets management.
