from datetime import date

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select

from .auth import hash_password
from .db import SessionLocal, engine
from .models import Base, Course, Enrollment, Invoice, Student, Teacher, User, UserRole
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
						Student(
							name="Carol Wang", phone="0900000003",
							nickname="Carol", dob=date(2011, 3, 15), gender="Female",
							nationality="Chinese", current_school="Beijing Academy", occupation="Student"
						),
						Student(
							name="David Kumar", phone="0900000004",
							nickname="Dave", dob=date(2010, 11, 8), gender="Male",
							nationality="Indian", current_school="Delhi International", occupation="Student"
						),
						Student(
							name="Emma Martinez", phone="0900000005",
							nickname="Em", dob=date(2009, 6, 20), gender="Female",
							nationality="Spanish", current_school="Madrid High", occupation="Student"
						),
						Student(
							name="Frank Johnson", phone="0900000006",
							nickname="Frank", dob=date(2011, 1, 10), gender="Male",
							nationality="British", current_school="London School", occupation="Student"
						),
					]
				)
				await session.flush()

			teacher_count = await session.scalar(select(func.count()).select_from(Teacher))
			if not teacher_count:
				teacher_user = await session.scalar(select(User).where(User.username == "teacher"))
				if teacher_user:
					session.add_all([
						Teacher(
							user_id=teacher_user.id,
							full_name="Sensei Sato",
							nickname="Sato-sensei",
							phone="08012345678",
							specialty="Japanese",
							bio="Experienced Japanese teacher with 10 years of experience.",
							is_active=True,
						),
						Teacher(
							user_id=teacher_user.id,
							full_name="Ms. Emily Brown",
							nickname="Emily",
							phone="08087654321",
							specialty="English",
							bio="Native English speaker specializing in conversation.",
							is_active=True,
						),
						Teacher(
							user_id=teacher_user.id,
							full_name="Mr. Lee Chen",
							nickname="Lee",
							phone="08098765432",
							specialty="Mathematics",
							bio="Math tutor with expertise in STEM education.",
							is_active=True,
						),
					])
					await session.flush()

			course_count = await session.scalar(select(func.count()).select_from(Course))
			if not course_count:
				teachers = (await session.execute(select(Teacher).order_by(Teacher.id))).scalars().all()
				if teachers:
					session.add_all(
						[
							Course(name="English Beginner", price=20000, max_seats=15, teacher_id=teachers[0].id),
							Course(name="Japanese Beginner", price=20000, max_seats=12, teacher_id=teachers[0].id),
							Course(name="English Intermediate", price=25000, max_seats=10, teacher_id=teachers[1].id),
							Course(name="Math Advanced", price=30000, max_seats=8, teacher_id=teachers[2].id),
							Course(name="TOEFL Prep", price=35000, max_seats=6, teacher_id=teachers[1].id),
						]
					)
					await session.flush()

			enrollment_count = await session.scalar(select(func.count()).select_from(Enrollment))
			if not enrollment_count:
				students = (await session.execute(select(Student).order_by(Student.id))).scalars().all()
				courses = (await session.execute(select(Course).order_by(Course.id))).scalars().all()
				from .models import InvoiceStatus
				
				if students and courses:
					enrollments_to_create = [
						(students[0], courses[0]), (students[1], courses[0]), (students[2], courses[0]),
						(students[3], courses[0]), (students[4], courses[1]), (students[5], courses[1]),
						(students[0], courses[2]), (students[1], courses[2]), (students[2], courses[3]),
						(students[3], courses[3]), (students[4], courses[4]), (students[5], courses[4]),
					]
					
					for student, course in enrollments_to_create:
						enrollment = Enrollment(student_id=student.id, course_id=course.id)
						session.add(enrollment)
						await session.flush()
						
						# Create invoices with different statuses for variety
						status = [InvoiceStatus.pending, InvoiceStatus.awaiting_confirmation, InvoiceStatus.paid][
							enrollments_to_create.index((student, course)) % 3
						]
						invoice = Invoice(enrollment_id=enrollment.id, amount=course.price, status=status)
						session.add(invoice)

			await session.commit()
		except Exception:
			await session.rollback()
			raise