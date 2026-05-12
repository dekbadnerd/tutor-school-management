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

### Authentication (Phase 1)

**Public Endpoints:**
- `GET http://localhost:8000/health` — Service health check
- `POST http://localhost:8000/login` — Login with username/password

**Login Request:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Login Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "role": "admin",
  "username": "admin"
}
```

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

**Current User:**
- `GET http://localhost:8000/me` — Requires authentication, returns current user info

### Protected Endpoints (RBAC)

All endpoints below require authentication. Access is controlled by role:

**Admin** — Full access to all operations
**Receptionist** — Students/enrollments CRUD, courses read-only, dashboard read
**Teacher** — Read-only access to students, courses, enrollments, dashboard

Students:
- `GET http://localhost:8000/students`
- `GET http://localhost:8000/students/{student_id}`
- `POST http://localhost:8000/students`
- `PATCH http://localhost:8000/students/{student_id}`
- `DELETE http://localhost:8000/students/{student_id}`

Courses:
- `GET http://localhost:8000/courses`
- `GET http://localhost:8000/courses/{course_id}`
- `POST http://localhost:8000/courses`
- `PATCH http://localhost:8000/courses/{course_id}`
- `DELETE http://localhost:8000/courses/{course_id}`

Enrollments:
- `GET http://localhost:8000/enrollments`
- `GET http://localhost:8000/enrollments/{enrollment_id}`
- `POST http://localhost:8000/enrollments`
- `DELETE http://localhost:8000/enrollments/{enrollment_id}`

Example enrollment request body:
```json
{ "student_id": 1, "course_id": 1 }
```

Dashboard:
- `GET http://localhost:8000/dashboard-stats` — Returns total counts and course analytics

OpenAPI docs (FastAPI default):
- `http://localhost:8000/docs` — Interactive API documentation (authentication required for protected endpoints)

## Frontend (React + Tailwind)

Frontend project is in `frontend/` and includes pages for:
- **Login** — Username/password authentication (redirects to dashboard if already logged in)
- **Dashboard** — System statistics and analytics
- **Students** — Full CRUD operations (role-restricted)
- **Courses** — Full CRUD operations (admin/receptionist only)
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
