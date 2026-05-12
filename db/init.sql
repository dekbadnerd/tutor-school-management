CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS courses (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    max_seats INTEGER NOT NULL CHECK (max_seats >= 0)
);

CREATE TABLE IF NOT EXISTS enrollments (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
    enrollment_date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    hashed_password TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('receptionist', 'teacher', 'admin'))
);

-- Minimal seed data (safe to delete; no schema impact)
INSERT INTO students (name, phone)
SELECT * FROM (VALUES
    ('Alice Tanaka', '090-0000-0001'),
    ('Bob Smith', '090-0000-0002')
) AS v(name, phone)
WHERE NOT EXISTS (SELECT 1 FROM students);

INSERT INTO courses (name, price, max_seats)
SELECT * FROM (VALUES
    ('English Beginner', 20000, 2),
    ('Japanese Beginner', 20000, 2)
) AS v(name, price, max_seats)
WHERE NOT EXISTS (SELECT 1 FROM courses);
