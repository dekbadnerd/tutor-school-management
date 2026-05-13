from datetime import date

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select

from .auth import hash_password
from .db import SessionLocal, engine
from .models import Base, Course, Enrollment, Student, Teacher, User, UserRole
from .routes import router

app = FastAPI(title="Tutor School Management")

app.add_middleware(
	CORSMiddleware,
	allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
	allow_credentials=True,
	allow_methods=["*"],
	allow_headers=["*"],
)

app.include_router(router)


@app.on_event("startup")
async def seed_demo_data() -> None:
	async with engine.begin() as conn:
		await conn.run_sync(Base.metadata.create_all)

	async with SessionLocal() as session:
		try:
			for username, role, password in [
				("admin", UserRole.admin, "admin123"),
				("reception", UserRole.receptionist, "reception123"),
				("teacher", UserRole.teacher, "teacher123"),
			]:
				existing_user = await session.scalar(select(User).where(User.username == username))
				if existing_user is None:
					session.add(User(username=username, hashed_password=hash_password(password), role=role))

			student_count = await session.scalar(select(func.count()).select_from(Student))
			if not student_count:
				session.add_all(
					[
						Student(
							name="Alice Tanaka", phone="0900000001",
							nickname="Ali", dob=date(2010, 5, 12), gender="Female",
							nationality="Japanese", current_school="Tokyo High", occupation="Student"
						),
						Student(
							name="Bob Smith", phone="0900000002",
							nickname="Bobby", dob=date(2009, 8, 22), gender="Male",
							nationality="American", current_school="International School", occupation="Student"
						),
					]
				)
				await session.flush()

			teacher_count = await session.scalar(select(func.count()).select_from(Teacher))
			if not teacher_count:
				teacher_user = await session.scalar(select(User).where(User.username == "teacher"))
				if teacher_user:
					session.add(
						Teacher(
							user_id=teacher_user.id,
							full_name="Sensei Sato",
							nickname="Sato-sensei",
							phone="08012345678",
							specialty="Japanese",
							bio="Experienced Japanese teacher with 10 years of experience.",
							is_active=True,
						)
					)
					await session.flush()

			course_count = await session.scalar(select(func.count()).select_from(Course))
			if not course_count:
				session.add_all(
					[
						Course(name="English Beginner", price=20000, max_seats=2),
						Course(name="Japanese Beginner", price=20000, max_seats=2),
					]
				)
				await session.flush()

			enrollment_count = await session.scalar(select(func.count()).select_from(Enrollment))
			if not enrollment_count:
				students = (await session.execute(select(Student).order_by(Student.id))).scalars().all()
				courses = (await session.execute(select(Course).order_by(Course.id))).scalars().all()
				if students and courses:
					enrollments_to_add = []
					for student, course in list(zip(students, courses))[:2]:
						enrollments_to_add.append(Enrollment(student_id=student.id, course_id=course.id))
					if enrollments_to_add:
						session.add_all(enrollments_to_add)

			await session.commit()
		except Exception:
			await session.rollback()
			raise