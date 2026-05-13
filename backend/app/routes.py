from __future__ import annotations

import asyncio
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fpdf import FPDF
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from .auth import create_access_token, verify_password
from .dependencies import get_current_user, require_roles
from .db import get_session
from .models import Course, Enrollment, Invoice, InvoiceStatus, Student, User, UserRole
from .schemas import (
    CourseAnalytics,
    CourseCreate,
    CourseOut,
    CourseUpdate,
    DashboardStatsOut,
    CurrentUserOut,
    EnrollmentCreate,
    EnrollmentOut,
    LoginRequest,
    StudentCreate,
    StudentOut,
    StudentUpdate,
    TokenOut,
)

router = APIRouter()

READ_ROLES = (UserRole.admin, UserRole.receptionist, UserRole.teacher)
WRITE_STUDENT_ENROLLMENT_ROLES = (UserRole.admin, UserRole.receptionist)
WRITE_COURSE_ROLES = (UserRole.admin,)
INVOICE_ROLES = (UserRole.admin, UserRole.receptionist)


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.post("/login", response_model=TokenOut)
async def login(
    payload: LoginRequest,
    session: AsyncSession = Depends(get_session),
) -> TokenOut:
    user = await session.scalar(select(User).where(User.username == payload.username))
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password")

    access_token = create_access_token(subject=str(user.id), role=user.role.value)
    return TokenOut(access_token=access_token, role=user.role, username=user.username)


@router.get("/me", response_model=CurrentUserOut)
async def get_me(current_user: User = Depends(get_current_user)) -> CurrentUserOut:
    return current_user


@router.get("/students", response_model=list[StudentOut])
async def list_students(
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*READ_ROLES)),
) -> list[StudentOut]:
    result = await session.execute(select(Student).order_by(Student.id))
    return list(result.scalars().all())


@router.post("/students", response_model=StudentOut, status_code=status.HTTP_201_CREATED)
async def create_student(
    payload: StudentCreate,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_STUDENT_ENROLLMENT_ROLES)),
) -> StudentOut:
    student = Student(name=payload.name, phone=payload.phone)
    session.add(student)
    await session.commit()
    await session.refresh(student)
    return student


@router.get("/students/{student_id}", response_model=StudentOut)
async def get_student(
    student_id: int,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*READ_ROLES)),
) -> StudentOut:
    student = await session.get(Student, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.patch("/students/{student_id}", response_model=StudentOut)
async def update_student(
    student_id: int,
    payload: StudentUpdate,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_STUDENT_ENROLLMENT_ROLES)),
) -> StudentOut:
    if payload.name is None and payload.phone is None:
        raise HTTPException(status_code=400, detail="No fields to update")

    student = await session.get(Student, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")

    if payload.name is not None:
        student.name = payload.name
    if payload.phone is not None:
        student.phone = payload.phone

    await session.commit()
    await session.refresh(student)
    return student


@router.delete("/students/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student(
    student_id: int,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_STUDENT_ENROLLMENT_ROLES)),
) -> Response:
    try:
        student = await session.get(Student, student_id)
        if student is None:
            raise HTTPException(status_code=404, detail="Student not found")

        await session.delete(student)
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(status_code=409, detail="Cannot delete student with enrollments")

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/courses", response_model=list[CourseOut])
async def list_courses(
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*READ_ROLES)),
) -> list[CourseOut]:
    result = await session.execute(select(Course).order_by(Course.id))
    return list(result.scalars().all())


@router.post("/courses", response_model=CourseOut, status_code=status.HTTP_201_CREATED)
async def create_course(
    payload: CourseCreate,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_COURSE_ROLES)),
) -> CourseOut:
    course = Course(name=payload.name, price=payload.price, max_seats=payload.max_seats)
    session.add(course)
    await session.commit()
    await session.refresh(course)
    return course


@router.get("/courses/{course_id}", response_model=CourseOut)
async def get_course(
    course_id: int,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*READ_ROLES)),
) -> CourseOut:
    course = await session.get(Course, course_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return course


@router.patch("/courses/{course_id}", response_model=CourseOut)
async def update_course(
    course_id: int,
    payload: CourseUpdate,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_COURSE_ROLES)),
) -> CourseOut:
    if payload.name is None and payload.price is None and payload.max_seats is None:
        raise HTTPException(status_code=400, detail="No fields to update")

    course = await session.get(Course, course_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")

    if payload.max_seats is not None:
        enrolled_count = await session.scalar(
            select(func.count()).select_from(Enrollment).where(Enrollment.course_id == course_id)
        )
        enrolled_count = int(enrolled_count or 0)
        if payload.max_seats < enrolled_count:
            raise HTTPException(
                status_code=409,
                detail="max_seats cannot be less than current enrollment count",
            )
        course.max_seats = payload.max_seats

    if payload.name is not None:
        course.name = payload.name
    if payload.price is not None:
        course.price = payload.price

    await session.commit()
    await session.refresh(course)
    return course


@router.delete("/courses/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_course(
    course_id: int,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_COURSE_ROLES)),
) -> Response:
    try:
        course = await session.get(Course, course_id)
        if course is None:
            raise HTTPException(status_code=404, detail="Course not found")

        await session.delete(course)
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(status_code=409, detail="Cannot delete course with enrollments")

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/enrollments", response_model=list[EnrollmentOut])
async def list_enrollments(
    student_id: int | None = Query(default=None, gt=0),
    course_id: int | None = Query(default=None, gt=0),
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*READ_ROLES)),
) -> list[EnrollmentOut]:
    stmt = select(Enrollment)
    if student_id is not None:
        stmt = stmt.where(Enrollment.student_id == student_id)
    if course_id is not None:
        stmt = stmt.where(Enrollment.course_id == course_id)

    result = await session.execute(stmt.order_by(Enrollment.id))
    return list(result.scalars().all())


@router.get("/enrollments/{enrollment_id}", response_model=EnrollmentOut)
async def get_enrollment(
    enrollment_id: int,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*READ_ROLES)),
) -> EnrollmentOut:
    enrollment = await session.get(Enrollment, enrollment_id)
    if enrollment is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment


@router.post(
    "/enrollments",
    response_model=EnrollmentOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_enrollment(
    payload: EnrollmentCreate,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_STUDENT_ENROLLMENT_ROLES)),
) -> EnrollmentOut:
    student = await session.get(Student, payload.student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")

    # Lock course row so seat checks + duplicate checks are race-safe.
    course = await session.scalar(select(Course).where(Course.id == payload.course_id).with_for_update())
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")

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
    enrolled_count = int(enrolled_count or 0)

    if enrolled_count >= course.max_seats:
        raise HTTPException(status_code=409, detail="Course is full")

    enrollment = Enrollment(student_id=payload.student_id, course_id=payload.course_id)
    session.add(enrollment)
    await session.flush()

    invoice = Invoice(enrollment_id=enrollment.id, amount=course.price)
    session.add(invoice)

    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise HTTPException(status_code=409, detail="Failed to create enrollment") from exc

    await session.refresh(enrollment)
    return enrollment


@router.get("/invoices")
async def list_invoices(
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*INVOICE_ROLES)),
) -> list[dict]:
    stmt = (
        select(
            Invoice.id,
            Invoice.enrollment_id,
            Invoice.amount,
            Invoice.status,
            Invoice.created_at,
            Student.name.label("student_name"),
            Course.name.label("course_name"),
        )
        .join(Enrollment, Invoice.enrollment_id == Enrollment.id)
        .join(Student, Enrollment.student_id == Student.id)
        .join(Course, Enrollment.course_id == Course.id)
        .order_by(Invoice.id.desc())
    )

    rows = (await session.execute(stmt)).all()
    return [
        {
            "id": row.id,
            "enrollment_id": row.enrollment_id,
            "amount": row.amount,
            "status": row.status.value if hasattr(row.status, "value") else str(row.status),
            "created_at": row.created_at,
            "student_name": row.student_name,
            "course_name": row.course_name,
        }
        for row in rows
    ]


@router.post("/invoices/{invoice_id}/pay")
async def pay_invoice(
    invoice_id: int,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*INVOICE_ROLES)),
) -> dict:
    invoice = await session.get(Invoice, invoice_id)
    if invoice is None:
        raise HTTPException(status_code=404, detail="Invoice not found")

    if invoice.status != InvoiceStatus.pending:
        raise HTTPException(status_code=409, detail="Invoice is not pending")

    await asyncio.sleep(1)
    invoice.status = InvoiceStatus.awaiting_confirmation

    await session.commit()
    await session.refresh(invoice)

    return {
        "id": invoice.id,
        "enrollment_id": invoice.enrollment_id,
        "amount": invoice.amount,
        "status": invoice.status.value,
        "created_at": invoice.created_at,
    }


@router.patch("/invoices/{invoice_id}/confirm")
async def confirm_invoice(
    invoice_id: int,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*INVOICE_ROLES)),
) -> dict:
    invoice = await session.get(Invoice, invoice_id)
    if invoice is None:
        raise HTTPException(status_code=404, detail="Invoice not found")

    if invoice.status != InvoiceStatus.awaiting_confirmation:
        raise HTTPException(status_code=409, detail="Invoice is not awaiting confirmation")

    invoice.status = InvoiceStatus.paid
    await session.commit()
    await session.refresh(invoice)

    return {
        "id": invoice.id,
        "enrollment_id": invoice.enrollment_id,
        "amount": invoice.amount,
        "status": invoice.status.value,
        "created_at": invoice.created_at,
    }


@router.get("/invoices/{invoice_id}/pdf")
async def get_invoice_pdf(
    invoice_id: int,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*INVOICE_ROLES)),
) -> Response:
    stmt = (
        select(
            Invoice.id,
            Invoice.amount,
            Invoice.status,
            Invoice.created_at,
            Student.name.label("student_name"),
            Course.name.label("course_name"),
        )
        .join(Enrollment, Invoice.enrollment_id == Enrollment.id)
        .join(Student, Enrollment.student_id == Student.id)
        .join(Course, Enrollment.course_id == Course.id)
        .where(Invoice.id == invoice_id)
        .limit(1)
    )

    row = (await session.execute(stmt)).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Invoice not found")

    status_value = row.status.value if hasattr(row.status, "value") else str(row.status)
    created_at: datetime | None = row.created_at
    created_at_text = created_at.strftime("%Y-%m-%d %H:%M") if created_at else "-"
    amount_text = f"{float(row.amount):,.2f} Baht"

    pdf = FPDF(orientation="P", unit="mm", format="A4")
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    pdf.set_font("Helvetica", "B", 18)
    pdf.cell(0, 10, "Ryota Japanese & English School", ln=True)

    pdf.set_font("Helvetica", "", 12)
    pdf.cell(0, 7, f"Invoice #: {row.id}", ln=True)
    pdf.ln(2)

    pdf.set_draw_color(220, 220, 220)
    pdf.line(10, pdf.get_y(), 200, pdf.get_y())
    pdf.ln(6)

    def add_field(label: str, value: str) -> None:
        label_width = 45
        value_width = pdf.w - pdf.l_margin - pdf.r_margin - label_width

        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(label_width, 7, f"{label}:")
        pdf.set_font("Helvetica", "", 11)
        pdf.multi_cell(value_width, 7, str(value) if value is not None else "-")

    add_field("Student", row.student_name)
    add_field("Course", row.course_name)
    add_field("Amount", amount_text)
    add_field("Date", created_at_text)
    add_field("Status", status_value)

    pdf.ln(8)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_text_color(120, 120, 120)
    pdf.multi_cell(
        0,
        5,
        "Note: This invoice is generated for a manual transfer workflow. "
        "After payment, it will be marked as awaiting confirmation until confirmed by staff.",
    )

    pdf_bytes = pdf.output(dest="S")
    if isinstance(pdf_bytes, str):
        pdf_bytes = pdf_bytes.encode("latin-1")
    elif isinstance(pdf_bytes, bytearray):
        pdf_bytes = bytes(pdf_bytes)

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="invoice-{invoice_id}.pdf"'},
    )


@router.delete("/enrollments/{enrollment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_enrollment(
    enrollment_id: int,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_STUDENT_ENROLLMENT_ROLES)),
) -> Response:
    enrollment = await session.get(Enrollment, enrollment_id)
    if enrollment is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")

    await session.delete(enrollment)
    await session.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/dashboard-stats", response_model=DashboardStatsOut)
async def get_dashboard_stats(
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*READ_ROLES)),
) -> DashboardStatsOut:
    """
    Get dashboard statistics: total counts and course-level analytics.
    """
    # Query total students count
    total_students = await session.scalar(
        select(func.count()).select_from(Student)
    )

    # Query total courses count
    total_courses = await session.scalar(
        select(func.count()).select_from(Course)
    )

    # Query total enrollments count
    total_enrollments = await session.scalar(
        select(func.count()).select_from(Enrollment)
    )

    # Get course-level analytics
    courses_data = await session.execute(
        select(Course.id, Course.name, Course.max_seats)
    )
    
    courses_analytics = []
    for course in courses_data.all():
        course_id, course_name, max_seats = course
        
        # Count enrollments for this course
        enrolled_count = await session.scalar(
            select(func.count()).select_from(Enrollment)
            .where(Enrollment.course_id == course_id)
        )
        enrolled_count = int(enrolled_count or 0)
        
        # Calculate utilization percentage
        utilization_percentage = (enrolled_count / max_seats * 100) if max_seats > 0 else 0
        
        courses_analytics.append(
            CourseAnalytics(
                course_id=course_id,
                course_name=course_name,
                total_enrolled=enrolled_count,
                max_seats=max_seats,
                utilization_percentage=round(utilization_percentage, 1),
            )
        )

    return DashboardStatsOut(
        total_students=total_students or 0,
        total_courses=total_courses or 0,
        total_enrollments=total_enrollments or 0,
        courses_analytics=courses_analytics,
    )