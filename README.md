# Tutor School Management MVP

A comprehensive, role-based school management system built with FastAPI, React, and PostgreSQL. It features student management, course enrollment, invoicing, and a business dashboard.

## Tech Stack
- **Backend**: FastAPI, SQLAlchemy (async), PostgreSQL, PyJWT, fpdf2 (for invoices)
- **Frontend**: React, Vite, React Router, Tailwind CSS (optional/used for styling)
- **Infrastructure**: Docker, Docker Compose

---

## 🚀 Setup & Running the Application

Security is strictly enforced in this application. There are no fallback default credentials in the infrastructure files. You **must** configure your environment variables before running the application.

### 1. Configure Environment Variables
Copy the example environment file and fill in your secure details:
```bash
cp .env.example .env
```

Ensure your `.env` file includes the required variables:
- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`: Database credentials
- `PGADMIN_DEFAULT_EMAIL`, `PGADMIN_DEFAULT_PASSWORD`: Your login for pgAdmin
- `JWT_SECRET`: A secure random string for JWT token generation
- `JWT_ALGORITHM`: e.g., `HS256`
- `JWT_EXPIRATION_MINUTES`: e.g., `480`

### 2. Start the Infrastructure
Run the application using Docker Compose. This will spin up the FastAPI backend, PostgreSQL database, and pgAdmin.

```bash
docker compose up -d --build
```
*(To run in attached mode and view logs in your terminal, omit the `-d` flag).*

---

## 🖥️ Frontend Development

The frontend project is located in the `frontend/` directory.

### Running Locally
To run the frontend locally for development:
```bash
cd frontend
cp .env.example .env  # Ensure VITE_API_BASE_URL is set (default: http://localhost:8000)
npm install
npm run dev
```

**Frontend URL:** [http://localhost:5173](http://localhost:5173)

### Features
- **Login**: Username/password authentication (redirects to dashboard if already logged in).
- **Dashboard**: Business-focused system statistics, revenue tracking, course utilization charts, and recent invoices.
- **Students**: Full CRUD operations (role-restricted) with extended profiles.
- **Teachers**: Full CRUD operations and User Account creation (Admin only).
- **Courses**: Full CRUD operations (Admin only) with Teacher assignment.
- **Enrollments**: List/filter/create/delete (role-restricted).

*All pages except login are protected and require authentication. Unauthenticated users are redirected to `/login`.*

---

## 🔐 Authentication & RBAC

The backend API uses stateless JWT authentication. All protected endpoints require an `Authorization` header:
```
Authorization: Bearer <access_token>
```

### Roles and Permissions
Access is strictly controlled by Role-Based Access Control (RBAC):
- **Admin**: Full access to all operations.
- **Receptionist**: Students/enrollments/invoices CRUD, courses/teachers read-only, dashboard read.
- **Teacher**: Read-only access to students, courses, enrollments, dashboard.

### Demo Users (Seeded at Startup)
The database seeds the following demo users automatically if the database is empty:
| Username  | Password     | Role         |
|-----------|--------------|--------------|
| admin     | admin123     | admin        |
| reception | reception123 | receptionist |
| teacher   | teacher123   | teacher      |

---

## 🔌 API Endpoints

### Public Endpoints
- `GET /health` — Service health check
- `POST /login` — Login with username/password

### Protected Endpoints
**Users & Auth:**
- `GET /me` — Returns current authenticated user info
- `POST /users` — Create a new user account (Admin only)
- `GET /users/teachers` — List all user accounts with the `teacher` role (Admin/Receptionist only)

**Students:**
- `GET /students` | `GET /students/{id}` | `POST /students` | `PATCH /students/{id}` | `DELETE /students/{id}`

**Teachers:**
- `GET /teachers` | `GET /teachers/{id}` | `POST /teachers`* | `PATCH /teachers/{id}`* | `DELETE /teachers/{id}`* *(Admin only)*

**Courses:**
- `GET /courses` | `GET /courses/{id}` | `POST /courses`* | `PATCH /courses/{id}`* | `DELETE /courses/{id}`* *(Admin only)*

**Enrollments:**
- `GET /enrollments` | `GET /enrollments/{id}` | `POST /enrollments` | `DELETE /enrollments/{id}`

**Invoices:**
- `GET /invoices` — List invoices
- `POST /invoices/{id}/pay` — Mark invoice as awaiting confirmation
- `PATCH /invoices/{id}/confirm` — Confirm payment (Admin/Receptionist)
- `GET /invoices/{id}/pdf` — Generates a professional PDF invoice using fpdf2

**Dashboard:**
- `GET /dashboard-stats` — Returns total counts, revenue, recent invoices, and course analytics.

OpenAPI docs (FastAPI default) are available at: [http://localhost:8000/docs](http://localhost:8000/docs) (Authentication required for protected endpoints).

---

## 🐘 pgAdmin (Database Management)

A pgAdmin instance is included for easy database management.
- **URL**: [http://localhost:5050](http://localhost:5050)
- **Login**: Use the `PGADMIN_DEFAULT_EMAIL` and `PGADMIN_DEFAULT_PASSWORD` you set in your `.env` file.

**To connect to the database within pgAdmin:**
1. Add a new server.
2. **Host name/address**: `db`
3. **Port**: `5432`
4. **Maintenance database**: Use your `POSTGRES_DB` value.
5. **Username / Password**: Use your `POSTGRES_USER` and `POSTGRES_PASSWORD` values.
