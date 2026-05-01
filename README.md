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

Health:
- `GET http://localhost:8000/health`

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

OpenAPI docs (FastAPI default):
- `http://localhost:8000/docs`

## Frontend (React + Tailwind)

Frontend project is in `frontend/` and includes pages for:
- Health (`GET /health`)
- Students (full CRUD + `GET /students/{student_id}`)
- Courses (full CRUD + `GET /courses/{course_id}`)
- Enrollments (list/filter/create/delete + `GET /enrollments/{enrollment_id}`)

Run frontend locally:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend URL:
- `http://localhost:5173`

Environment variable:
- `VITE_API_BASE_URL` (default fallback in code is `http://localhost:8000`)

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
