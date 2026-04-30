# Tutor School Management MVP

## Run

```bash
docker compose up --build
```

## API

- `GET http://localhost:8000/courses`
- `POST http://localhost:8000/enrollments`

Example enrollment request body:

```json
{ "student_id": 1, "course_id": 1 }
```

OpenAPI docs (FastAPI default):
- `http://localhost:8000/docs`
