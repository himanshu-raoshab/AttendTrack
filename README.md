# AttendTrack – Student Attendance Management System

A full-stack MERN capstone project with role-based access for Admin, Teacher and Student.

## Stack
- Backend: Node.js, Express, MongoDB/Mongoose, dotenv, bcrypt, JWT
- Frontend: React + Vite, React Router, Fetch API, Context API
- API testing: Postman collection included

## Requirements
- Node.js 18+
- MongoDB local or Atlas connection

## Setup

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
```
Edit `.env` and set `MONGO_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`.
```bash
npm run dev
```
Backend runs at `http://localhost:5000`.

### 2. Frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL (normally `http://localhost:5173`).

### 3. Create the first admin
Register normally through the API or UI, then promote the account in MongoDB:
```js
use attendtrack
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
```
For a classroom demo, create teacher/student accounts using the Register page and have the admin/teacher manage courses and enrolments.

## Main features
- Register/login with bcrypt password hashing
- Short-lived JWT access token and refresh-token flow
- Role-based middleware (`admin`, `teacher`, `student`)
- MVC backend structure
- Course creation and student enrolment
- Daily attendance marking and bulk upsert
- Attendance editing with an audit trail
- Subject-wise attendance aggregation and shortage list
- React routing, controlled forms, Context API and protected routes
- Centralized error handling, validation, indexes and Postman collection

## API overview
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/refresh` | Public (refresh token) |
| POST | `/api/auth/logout` | Authenticated |
| GET | `/api/auth/me` | Authenticated |
| GET/POST | `/api/courses` | Authenticated / Admin or Teacher |
| GET | `/api/courses/:id` | Authenticated |
| POST | `/api/courses/:id/enrol` | Admin or Teacher |
| GET | `/api/attendance/course/:courseId?date=YYYY-MM-DD` | Teacher/Admin |
| POST | `/api/attendance/bulk` | Teacher/Admin |
| PATCH | `/api/attendance/:id` | Teacher/Admin |
| GET | `/api/attendance/my-summary` | Student |
| GET | `/api/attendance/shortage?threshold=75` | Admin/Teacher |

## Notes
- Refresh tokens are stored as hashes in the User document; the raw token is returned to the client.
- This teaching project stores tokens in browser localStorage for simplicity. For production, prefer secure, HttpOnly cookies and add CSRF protection.
- The first admin promotion is intentionally a manual setup step so public registration cannot grant admin privileges.
- The API uses UTC-normalized date keys (`YYYY-MM-DD`) for attendance uniqueness.
