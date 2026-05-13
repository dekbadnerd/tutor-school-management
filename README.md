# Tutor School Management MVP

## Run

```bash
docker compose up -d --build
```

To run in attached mode (logs in your terminal):

```bash
docker compose up --build
```

## API

### Authentication & Users

**Public Endpoints:**
- `GET http://localhost:8000/health` — Service health check
- `POST http://localhost:8000/login` — Login with username/password

**Protected User Endpoints:**
- `GET http://localhost:8000/me` — Returns current authenticated user info
- `POST http://localhost:8000/users` — Create a new user account (Admin only)
- `GET http://localhost:8000/users/teachers` — List all user accounts with the `teacher` role (Admin/Receptionist only)

**Demo Users (seeded at startup):**
| Username | Password | Role |
|----------|----------|------|
| admin | admin123 | admin |
| reception | reception123 | receptionist |
| teacher | teacher123 | teacher |

**Using Tokens:**
All protected endpoints require an `Authorization` header with the access token:
```
Authorization: Bearer <access_token>
```

### Protected Endpoints (RBAC)

All endpoints below require authentication. Access is controlled by role:

**Admin** — Full access to all operations
**Receptionist** — Students/enrollments/invoices CRUD, courses/teachers read-only, dashboard read
**Teacher** — Read-only access to students, courses, enrollments, dashboard

**Students:**
- `GET /students`
- `GET /students/{student_id}`
- `POST /students`
- `PATCH /students/{student_id}`
- `DELETE /students/{student_id}`

**Teachers:**
- `GET /teachers`
- `GET /teachers/{teacher_id}`
- `POST /teachers` (Admin only)
- `PATCH /teachers/{teacher_id}` (Admin only)
- `DELETE /teachers/{teacher_id}` (Admin only)

**Courses:**
- `GET /courses`
- `GET /courses/{course_id}`
- `POST /courses` (Admin only)
- `PATCH /courses/{course_id}` (Admin only)
- `DELETE /courses/{course_id}` (Admin only)

**Enrollments:**
- `GET /enrollments`
- `GET /enrollments/{enrollment_id}`
- `POST /enrollments`
- `DELETE /enrollments/{enrollment_id}`

**Invoices:**
- `GET /invoices`
- `POST /invoices/{invoice_id}/pay`
- `PATCH /invoices/{invoice_id}/confirm`
- `GET /invoices/{invoice_id}/pdf` — Generates a professional PDF invoice using fpdf2

**Dashboard:**
- `GET /dashboard-stats` — Returns total counts (students, courses, enrollments, revenue), recent invoices, and course analytics.

OpenAPI docs (FastAPI default):
- `http://localhost:8000/docs` — Interactive API documentation (authentication required for protected endpoints)

## Frontend (React + Tailwind)

Frontend project is in `frontend/` and includes pages for:
- **Login** — Username/password authentication (redirects to dashboard if already logged in)
- **Dashboard** — Business-focused system statistics, revenue tracking, course utilization charts, and recent invoices
- **Students** — Full CRUD operations (role-restricted) with extended profiles
- **Teachers** — Full CRUD operations and User Account creation (Admin only)
- **Courses** — Full CRUD operations (Admin only) with Teacher assignment
- **Enrollments** — List/filter/create/delete (role-restricted)

All pages except login are protected and require authentication. Unauthenticated users are redirected to `/login`.

Run frontend locally:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend URL:
- `http://localhost:5173`

Environment variables:
- `VITE_API_BASE_URL` (default fallback in code is `http://localhost:8000`)

**Testing the login flow locally:**
```bash
# Start backend
docker compose up --build

# In another terminal, start frontend
cd frontend
npm run dev

# Open http://localhost:5173 → redirects to /login
# Use demo credentials (e.g., admin / admin123)
# Token is persisted in localStorage and survives page refresh
# Click Logout to clear token and return to login
```

## pgAdmin

- URL: `http://localhost:5050`
- Default login (can be overridden by env vars in `docker-compose.yml`):
	- Email: `admin@example.com`
	- Password: `admin1234`

Add a new server in pgAdmin:
- Host name/address: `db`
- Port: `5432`
- Maintenance database: `tutor`
- Username: `tutor`
- Password: `tutor`
