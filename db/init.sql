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

CREATE TABLE IF NOT EXISTS invoices (
    id SERIAL PRIMARY KEY,
    enrollment_id INTEGER NOT NULL UNIQUE REFERENCES enrollments(id) ON DELETE RESTRICT,
    amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'awaiting_confirmation', 'paid')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Minimal seed data (safe to delete; no schema impact)
INSERT INTO students (name, phone)
SELECT * FROM (VALUES
    ('Alice Tanaka', '0900000001'),
    ('Bob Smith', '0900000002')
) AS v(name, phone)
WHERE NOT EXISTS (SELECT 1 FROM students);

INSERT INTO courses (name, price, max_seats)
SELECT * FROM (VALUES
    ('English Beginner', 20000, 2),
    ('Japanese Beginner', 20000, 2)
) AS v(name, price, max_seats)
WHERE NOT EXISTS (SELECT 1 FROM courses);

-- Seed a couple of enrollments so invoices have valid foreign keys
WITH seed_enrollments AS (
    SELECT s.id AS student_id, c.id AS course_id
    FROM students s
    JOIN courses c ON c.name = 'English Beginner'
    WHERE s.name = 'Alice Tanaka'

    UNION ALL

    SELECT s.id AS student_id, c.id AS course_id
    FROM students s
    JOIN courses c ON c.name = 'Japanese Beginner'
    WHERE s.name = 'Bob Smith'
)
INSERT INTO enrollments (student_id, course_id)
SELECT student_id, course_id
FROM seed_enrollments
WHERE NOT EXISTS (SELECT 1 FROM enrollments);

-- Seed invoices for the seeded enrollments (amount matches the course price)
INSERT INTO invoices (enrollment_id, amount, status)
SELECT e.id,
             c.price,
             CASE
                 WHEN s.name = 'Bob Smith' AND c.name = 'Japanese Beginner' THEN 'awaiting_confirmation'
                 ELSE 'pending'
             END
FROM enrollments e
JOIN students s ON s.id = e.student_id
JOIN courses c ON c.id = e.course_id
WHERE NOT EXISTS (SELECT 1 FROM invoices)
    AND (
        (s.name = 'Alice Tanaka' AND c.name = 'English Beginner')
        OR (s.name = 'Bob Smith' AND c.name = 'Japanese Beginner')
    );
