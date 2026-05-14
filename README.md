# Tutor School Management System

A comprehensive, role-based school management platform built with FastAPI, React, and PostgreSQL. Features full CRUD operations for students, teachers, courses, enrollment management, invoicing with PDF generation, and advanced business analytics dashboard.

## Tech Stack

**Backend:**
- FastAPI 0.115 with async support
- SQLAlchemy 2.0 (async ORM)
- PostgreSQL database
- PyJWT for authentication
- fpdf2 for invoice generation

**Frontend:**
- React 19 with Vite
- React Router 7 for navigation
- Recharts for data visualization
- Tailwind CSS 4 for styling
- Heroicons for UI icons

**Infrastructure:**
- Docker & Docker Compose
- pgAdmin 4 for database management

---

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose installed
- Environment variables configured (see below)

### 1. Configure Environment Variables
```bash
cp .env.example .env
```

Required environment variables:
- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` — Database credentials
- `PGADMIN_DEFAULT_EMAIL`, `PGADMIN_DEFAULT_PASSWORD` — pgAdmin login
- `JWT_SECRET` — Secure random string for JWT tokens
- `JWT_ALGORITHM` — e.g., `HS256`
- `JWT_EXPIRATION_MINUTES` — e.g., `480`

### 2. Start All Services
```bash
docker compose up -d --build
```

**Service URLs:**
- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:8000](http://localhost:8000)
- API Docs: [http://localhost:8000/docs](http://localhost:8000/docs)
- pgAdmin: [http://localhost:5050](http://localhost:5050)

### 3. Frontend Local Development
```bash
cd frontend
npm install
npm run dev
```

---

## 📊 Dashboard Features

The dashboard provides comprehensive business intelligence with the following analytics:

**Summary Statistics:**
- Total students enrolled
- Total revenue (all invoices)
- Pending revenue (unpaid invoices)
- Total active courses

**Analytics Visualizations:**

1. **Revenue by Course** (Bar Chart)
   - Shows course profitability
   - Y-axis displays revenue in Thai Baht (฿)

2. **Invoice Status Distribution** (Pie Chart)
   - Breakdown of invoices by status:
     - Paid (emerald)
     - Awaiting Confirmation (blue)
     - Pending (amber)

3. **Teacher Workload** (Horizontal Bar Chart)
   - Number of students per active teacher
   - Helps identify teacher capacity

4. **Course Capacity Utilization** (Stacked Bar Chart)
   - Shows enrolled vs. available seats per course
   - Visual indicator of course fill rates

5. **Course Details Table**
   - Course name, enrollment count, max seats
   - Utilization percentage with color coding

6. **Recent Invoices Table**
   - Latest 5 invoices with status badges
   - Student names and amounts

---

## 🎯 Core Features

### Authentication & Authorization
- JWT-based stateless authentication
- Role-Based Access Control (RBAC) with three roles:
  - **Admin**: Full system access
  - **Receptionist**: Student/enrollment/invoice management, read-only courses/teachers
  - **Teacher**: Read-only access to students, courses, enrollments, dashboard

### Student Management
- Full CRUD operations
- Extended profile fields: nickname, phone, DOB, gender, nationality, school, occupation
- Responsive data table with search/sort capabilities

### Teacher Management
- Full CRUD with user account creation (Admin only)
- Teacher-specific fields: specialty, bio, phone
- **is_active** toggle for managing active/inactive status
- Linked to user accounts for authentication

### Course Management
- Full CRUD operations (Admin only)
- Course capacity (max seats) with enrollment validation
- Price tracking in Thai Baht (฿)
- Teacher assignment with validation
- Seat availability checks during enrollment

### Enrollment Management
- Student-to-course enrollment with automatic invoice generation
- Duplicate enrollment prevention
- Course capacity validation
- Cascade delete for data integrity

### Invoice Management
- Automatic invoice generation on enrollment
- Three-status workflow: Pending → Awaiting Confirmation → Paid
- Professional PDF generation with:
  - Invoice header and customer details
  - Itemized course information
  - Payment instructions (bank transfer details)
  - Status indicators with color coding
- Invoice listing with status badges
- Download PDF invoice for each transaction

---

## 👥 User Roles & Permissions

| Feature | Admin | Receptionist | Teacher |
|---------|-------|--------------|---------|
| Students (CRUD) | ✅ | ✅ | ❌ (Read) |
| Teachers (CRUD) | ✅ | ❌ | ❌ (Read) |
| Courses (CRUD) | ✅ | ❌ | ❌ (Read) |
| Enrollments (CRUD) | ✅ | ✅ | ❌ (Read) |
| Invoices (Manage) | ✅ | ✅ | ❌ (Read) |
| Dashboard | ✅ | ✅ | ✅ |
| User Accounts | ✅ | ❌ | ❌ |

---

## 🔌 API Endpoints

### Public Endpoints
- `GET /health` — Service health check
- `POST /login` — Login with username/password

### Protected Endpoints (Authenticated Users)

**Current User:**
- `GET /me` — Get current authenticated user info

**User Management (Admin only):**
- `POST /users` — Create new user account
- `GET /users/teachers` — List teacher user accounts

**Students:**
- `GET /students` — List all students
- `GET /students/{id}` — Get student details
- `POST /students` — Create student (Receptionist+)
- `PATCH /students/{id}` — Update student (Receptionist+)
- `DELETE /students/{id}` — Delete student (Receptionist+)

**Teachers:**
- `GET /teachers` — List all teachers
- `GET /teachers/{id}` — Get teacher details
- `POST /teachers` — Create teacher (Admin only)
- `PATCH /teachers/{id}` — Update teacher (Admin only)
- `DELETE /teachers/{id}` — Delete teacher (Admin only)

**Courses:**
- `GET /courses` — List all courses
- `GET /courses/{id}` — Get course details
- `POST /courses` — Create course (Admin only)
- `PATCH /courses/{id}` — Update course (Admin only)
- `DELETE /courses/{id}` — Delete course (Admin only)

**Enrollments:**
- `GET /enrollments` — List enrollments (supports filtering by student_id/course_id)
- `GET /enrollments/{id}` — Get enrollment details
- `POST /enrollments` — Create enrollment (Receptionist+)
- `DELETE /enrollments/{id}` — Delete enrollment (Receptionist+)

**Invoices:**
- `GET /invoices` — List all invoices with student/course details
- `POST /invoices/{id}/pay` — Mark invoice as awaiting confirmation (Receptionist+)
- `PATCH /invoices/{id}/confirm` — Confirm payment/mark as paid (Receptionist+)
- `GET /invoices/{id}/pdf` — Download PDF invoice (Receptionist+)

**Dashboard:**
- `GET /dashboard-stats` — Get comprehensive dashboard analytics including:
  - Summary statistics (totals for students, revenue, courses)
  - Course analytics (revenue, utilization, capacity)
  - Teacher analytics (workload distribution)
  - Invoice status breakdown
  - Recent invoices

---

## 🗄️ Database Schema

### Users Table
- Stores authentication credentials and role assignment
- Linked to Teachers for instructor accounts

### Students Table
- Core student information with extended profile fields
- Linked to Enrollments

### Teachers Table
- Teacher profile and metadata
- `is_active` boolean field for managing active/inactive status
- Linked to Courses and Users

### Courses Table
- Course details (name, price, max seats)
- Linked to Teachers (instructor assignment)

### Enrollments Table
- Links Students to Courses
- Timestamps for enrollment date
- Automatic invoice generation on creation

### Invoices Table
- Stores transaction records
- Three statuses: pending, awaiting_confirmation, paid
- Linked to Enrollments
- Cascade delete for data integrity

---

## 🐘 Database Management

### pgAdmin Access
- **URL**: [http://localhost:5050](http://localhost:5050)
- **Credentials**: Use `PGADMIN_DEFAULT_EMAIL` and `PGADMIN_DEFAULT_PASSWORD` from `.env`

### Connecting to PostgreSQL
1. In pgAdmin, create a new server:
   - **Host**: `db` (Docker container name)
   - **Port**: `5432`
   - **Database**: `POSTGRES_DB` (from `.env`)
   - **Username**: `POSTGRES_USER` (from `.env`)
   - **Password**: `POSTGRES_PASSWORD` (from `.env`)

### Demo Data
The application automatically seeds the database with:
- 3 demo users (admin, receptionist, teacher)
- 6 sample students
- 3 sample teachers
- 5 sample courses
- 12 sample enrollments with varied invoice statuses

---

## 👤 Default Demo Accounts

| Username | Password | Role |
|----------|----------|------|
| `admin` | `admin123` | Admin |
| `reception` | `reception123` | Receptionist |
| `teacher` | `teacher123` | Teacher |

---

## 🛠️ Development Notes

### Backend Structure
- `/backend/app/main.py` — Application initialization and startup seed function
- `/backend/app/routes.py` — FastAPI endpoints and business logic
- `/backend/app/models.py` — SQLAlchemy ORM models
- `/backend/app/schemas.py` — Pydantic request/response validation
- `/backend/app/auth.py` — JWT and password hashing utilities
- `/backend/app/db.py` — Database session management
- `/backend/app/dependencies.py` — Dependency injection utilities

### Frontend Structure
- `/frontend/src/pages/` — Main page components (Dashboard, Students, Teachers, etc.)
- `/frontend/src/components/` — Reusable UI components (Modal, DataTable, etc.)
- `/frontend/src/services/` — API client functions for each resource
- `/frontend/src/index.css` — Global styles with Tailwind CSS

### Key Implementation Details
- **Async Database Operations**: All database operations use async/await for performance
- **Fresh Data on Updates**: After modifying records, the API returns freshly-queried data to prevent caching issues
- **Type Safety**: Strict type checking with Pydantic schemas and TypeScript-style React patterns
- **PDF Generation**: Invoices are generated on-demand with professional formatting
- **Role-Based Access**: Decorators and middleware enforce permission checks at endpoint level

### Testing the System
1. Log in with demo credentials
2. Navigate through different pages based on your role
3. Create, update, and delete records
4. Generate and download PDF invoices
5. Monitor dashboard analytics as data changes

---

## 📝 License

This project is part of an educational management system for Tutor School.
