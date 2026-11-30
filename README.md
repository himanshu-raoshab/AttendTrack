# AttendTrack – Student Attendance Management

A full-stack (MERN) attendance system for teachers, students and admins: course, class and
enrolment management, daily bulk attendance marking, attendance edits with a full audit trail,
per-student per-subject attendance percentages (MongoDB aggregation), and shortage lists with
student alerts below the required percentage.

## Tech stack

| Layer    | Tech |
|----------|------|
| Backend  | Node.js, Express, Mongoose, dotenv, bcrypt, jsonwebtoken, cookie-parser, cors, morgan |
| Frontend | React, react-router-dom, Context API (auth), Fetch API, TanStack Query (caching), Tailwind CSS, shadcn/ui |
| Database | MongoDB (local or Atlas) |
| Testing  | Postman collection (`postman/AttendTrack.postman_collection.json`, 46 requests / 63 assertions) |

## Folder structure

```
attendtrack/
├── server/                     # Express REST API (MVC)
│   ├── config/                 # env.js (dotenv + validation), db.js (Mongoose connection)
│   ├── models/                 # User, Course, Attendance (schemas, validation, indexes)
│   ├── controllers/            # auth, user, course, attendance, report
│   ├── routes/                 # /api/auth, /api/users, /api/courses, /api/attendance, /api/reports
│   ├── middleware/             # auth (protect + authorize RBAC), validateObjectId, errorHandler
│   ├── utils/                  # ApiError, asyncHandler, tokens, date helpers
│   ├── seed.js                 # demo data
│   ├── app.js / server.js
│   └── .env.example            # copy to .env – .env is git-ignored
├── client/                     # React app (Vite)
│   └── src/
│       ├── context/AuthContext.tsx   # Context API: user, login, register, logout, silent refresh
│       ├── components/ProtectedRoute.tsx  # protected + role-based pages
│       ├── lib/api.ts                # Fetch API wrapper (Bearer token, auto refresh on 401)
│       └── pages/                    # Login, Register, Admin, Teacher, Student, Attendance, Audit, Shortage
├── postman/AttendTrack.postman_collection.json
├── DEPLOYMENT.md
└── render.yaml
```

## Capstone checklist

| Requirement | Where |
|---|---|
| MVC folder structure | `server/models`, `controllers`, `routes`, `middleware`, `config` |
| `.env` config, never committed | `server/.env.example`, root `.gitignore` |
| bcrypt hashing + JWT access & refresh tokens | `models/User.js` (pre-save hash), `utils/tokens.js`, `controllers/authController.js` (refresh token rotation in httpOnly cookie) |
| Protected route | `GET /api/auth/me` (`protect`) – plus every non-auth route |
| Role-based (RBAC) routes | `authorize('admin')` on `/api/users`, course create/enrol; `authorize('teacher','admin')` on marking/reports; `authorize('student')` on `/api/reports/me` |
| Validation + relationships | Mongoose validators on all models; `Course.teacher → User`, `Course.students[] → User`, `Attendance.course → Course`, `Attendance.student → User` |
| Aggregation pipeline | `controllers/reportController.js` – `$match → $group → $lookup → $project` for percentages, shortage, overview |
| Index | Unique compound index `{ course, date, student }` on Attendance (one record per student per class day) + `{ student, course }`; unique `email`, `code`, sparse unique `rollNumber` |
| Centralised error handling | `middleware/errorHandler.js` – maps Validation/Cast/Duplicate/JWT errors to 400/401/404/409/500 |
| Postman | `postman/AttendTrack.postman_collection.json` |
| React routing, controlled forms, Context, protected pages | `client/src/App.tsx`, `pages/*`, `context/AuthContext.tsx`, `components/ProtectedRoute.tsx` |

## Run locally

Prerequisites: Node.js 18+ and MongoDB (local `mongod` or a free MongoDB Atlas cluster).

```bash
# 1. install
npm run install:all

# 2. configure the API
cp server/.env.example server/.env     # then edit MONGO_URI and the two JWT secrets
# generate a secret: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 3. seed demo data (safe to re-run; `node seed.js --reset` in /server rebuilds it)
npm run seed

# 4. start both (two terminals)
npm run dev:server     # http://localhost:5000/api
npm run dev:client     # http://localhost:5173
```

### Demo accounts (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | admin@attendtrack.edu | Admin@123 |
| Teacher | teacher@attendtrack.edu | Teacher@123 |
| Teacher | neha@attendtrack.edu | Teacher@123 |
| Student | student@attendtrack.edu | Student@123 |

## API overview (base `/api`)

| Method | Endpoint | Access |
|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` | public |
| GET | `/auth/me` | any logged-in user |
| GET/POST | `/users`, PATCH/DELETE `/users/:id` | admin |
| GET | `/courses`, `/courses/:id` | role-scoped (teacher: own, student: enrolled) |
| POST/PUT/DELETE | `/courses`, `/courses/:id` | admin |
| POST/DELETE | `/courses/:id/enroll`, `/courses/:id/enroll/:studentId` | admin |
| GET/POST | `/attendance/course/:courseId?date=YYYY-MM-DD` (roster / bulk mark) | teacher (own course), admin |
| PATCH | `/attendance/:id` (edit with reason → audit trail) | teacher, admin |
| GET | `/attendance/course/:courseId/sessions`, `/attendance/audit` | teacher, admin |
| GET | `/attendance/me` | student |
| GET | `/reports/percentage`, `/reports/shortage?threshold=`, `/reports/overview` | teacher, admin |
| GET | `/reports/me` | student |

Responses are `{ success: true, ... }` or `{ success: false, message }` with the correct HTTP status.

## Postman

Import `postman/AttendTrack.postman_collection.json`, set the `baseUrl` collection variable
(default `http://localhost:5000/api`), and run the collection top to bottom. Login requests store
tokens in collection variables automatically. Run headless with
`npx newman run postman/AttendTrack.postman_collection.json`.

Deployment: see [DEPLOYMENT.md](DEPLOYMENT.md).
