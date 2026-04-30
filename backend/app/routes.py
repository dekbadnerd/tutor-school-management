from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from .db import get_session
from .models import Course, Enrollment, Student
from .schemas import CourseOut, EnrollmentCreate, EnrollmentOut

router = APIRouter()


@router.get("/courses", response_model=list[CourseOut])
async def list_courses(session: AsyncSession = Depends(get_session)) -> list[CourseOut]:
    result = await session.execute(select(Course).order_by(Course.id))
    return list(result.scalars().all())


@router.post(
    "/enrollments",
    response_model=EnrollmentOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_enrollment(
    payload: EnrollmentCreate,
    session: AsyncSession = Depends(get_session),
) -> EnrollmentOut:
    async with session.begin():
        # Validate student exists
        student_exists = await session.scalar(
            select(func.count()).select_from(Student).where(Student.id == payload.student_id)
        )
        if not student_exists:
            raise HTTPException(status_code=404, detail="Student not found")

        # Lock course row so seat checks are race-safe.
        course = await session.scalar(
            select(Course).where(Course.id == payload.course_id).with_for_update()
        )
        if course is None:
            raise HTTPException(status_code=404, detail="Course not found")

        # Prevent duplicate enrollment for same student+course (MVP decision)
        existing = await session.scalar(
            select(Enrollment.id).where(
                Enrollment.student_id == payload.student_id,
                Enrollment.course_id == payload.course_id,
            )
        )
        if existing is not None:
            raise HTTPException(status_code=409, detail="Student already enrolled in course")

        enrolled_count = await session.scalar(
            select(func.count()).select_from(Enrollment).where(Enrollment.course_id == payload.course_id)
        )
        if enrolled_count is None:
            enrolled_count = 0

        if enrolled_count >= course.max_seats:
            raise HTTPException(status_code=409, detail="Course is full")

        enrollment = Enrollment(student_id=payload.student_id, course_id=payload.course_id)
        session.add(enrollment)
        await session.flush()
        await session.refresh(enrollment)

        return enrollment
