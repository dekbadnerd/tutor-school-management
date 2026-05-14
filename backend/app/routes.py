from __future__ import annotations

import asyncio
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fpdf import FPDF
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from .auth import create_access_token, verify_password, hash_password
from .dependencies import get_current_user, require_roles
from .db import get_session
from .models import Course, Enrollment, Invoice, InvoiceStatus, Student, Teacher, User, UserRole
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
    TeacherCreate,
    TeacherOut,
    TeacherUpdate,
    TokenOut,
    UserCreate,
    UserOut,
)

router = APIRouter()

READ_ROLES = (UserRole.admin, UserRole.receptionist, UserRole.teacher)
WRITE_STUDENT_ENROLLMENT_ROLES = (UserRole.admin, UserRole.receptionist)
WRITE_COURSE_ROLES = (UserRole.admin,)
WRITE_TEACHER_ROLES = (UserRole.admin,)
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
    student = Student(
        name=payload.name,
        phone=payload.phone,
        nickname=payload.nickname,
        dob=payload.dob,
        gender=payload.gender,
        nationality=payload.nationality,
        current_school=payload.current_school,
        occupation=payload.occupation,
    )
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
    update_data = payload.model_dump(exclude_unset=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    student = await session.get(Student, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")

    for key, value in update_data.items():
        setattr(student, key, value)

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


@router.post("/users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: UserCreate,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_TEACHER_ROLES)),
) -> UserOut:
    existing_user = await session.scalar(select(User).where(User.username == payload.username))
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already registered")

    hashed_pw = hash_password(payload.password)
    new_user = User(username=payload.username, hashed_password=hashed_pw, role=payload.role)
    session.add(new_user)
    await session.commit()
    await session.refresh(new_user)
    return new_user


@router.get("/users/teachers", response_model=list[UserOut])
async def list_teacher_users(
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*INVOICE_ROLES)),
) -> list[UserOut]:
    result = await session.execute(select(User).where(User.role == UserRole.teacher).order_by(User.id))
    return list(result.scalars().all())


@router.get("/teachers", response_model=list[TeacherOut])
async def list_teachers(
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*READ_ROLES)),
) -> list[TeacherOut]:
    
    result = await session.execute(
        select(Teacher)
        .order_by(Teacher.id)
        .execution_options(populate_existing=True)
    )
    return list(result.scalars().all())


@router.post("/teachers", response_model=TeacherOut, status_code=status.HTTP_201_CREATED)
async def create_teacher(
    payload: TeacherCreate,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_TEACHER_ROLES)),
) -> TeacherOut:
    user = await session.get(User, payload.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    teacher = Teacher(
        user_id=payload.user_id,
        full_name=payload.full_name,
        nickname=payload.nickname,
        phone=payload.phone,
        specialty=payload.specialty,
        bio=payload.bio,
        is_active=payload.is_active,
    )
    session.add(teacher)
    await session.commit()
    await session.refresh(teacher)
    return teacher


@router.get("/teachers/{teacher_id}", response_model=TeacherOut)
async def get_teacher(
    teacher_id: int,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*READ_ROLES)),
) -> TeacherOut:
    teacher = await session.get(Teacher, teacher_id)
    if teacher is None:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher


@router.patch("/teachers/{teacher_id}", response_model=TeacherOut)
async def update_teacher(
    teacher_id: int,
    payload: TeacherUpdate,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_TEACHER_ROLES)),
) -> TeacherOut:
    
    teacher = await session.get(Teacher, teacher_id)
    if teacher is None:
        raise HTTPException(status_code=404, detail="Teacher not found")

    update_data = payload.model_dump(exclude_unset=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    if "user_id" in update_data:
        user = await session.get(User, update_data["user_id"])
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
    
    for key, value in update_data.items():
        setattr(teacher, key, value)

    await session.commit()
    await session.refresh(teacher)
    
    return teacher


@router.delete("/teachers/{teacher_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_teacher(
    teacher_id: int,
    session: AsyncSession = Depends(get_session),
    _current_user: User = Depends(require_roles(*WRITE_TEACHER_ROLES)),
) -> Response:
    try:
        teacher = await session.get(Teacher, teacher_id)
        if teacher is None:
            raise HTTPException(status_code=404, detail="Teacher not found")

        await session.delete(teacher)
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(status_code=409, detail="Cannot delete teacher with existing records")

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
    course = Course(
        name=payload.name, 
        price=payload.price, 
        max_seats=payload.max_seats,
        teacher_id=payload.teacher_id,
    )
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
    if payload.name is None and payload.price is None and payload.max_seats is None and payload.teacher_id is None:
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
    if payload.teacher_id is not None:
        course.teacher_id = payload.teacher_id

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
    amount_str = f"{float(row.amount):,.2f}"

    pdf = FPDF(orientation="P", unit="mm", format="A4")
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    # 1. Header/Letterhead
    pdf.set_font("Helvetica", "B", 22)
    pdf.set_text_color(33, 37, 41)
    pdf.cell(0, 12, "Tutor School", ln=True, align="C")
    
    pdf.set_font("Helvetica", "", 11)
    pdf.set_text_color(100, 100, 100)
    pdf.cell(0, 6, "Professional Language Education", ln=True, align="C")
    pdf.ln(8)

    pdf.set_draw_color(200, 200, 200)
    pdf.line(10, pdf.get_y(), 200, pdf.get_y())
    pdf.ln(10)

    # 2. Customer Info (Left)
    pdf.set_font("Helvetica", "B", 16)
    pdf.set_text_color(0, 0, 0)
    pdf.cell(0, 8, "INVOICE", ln=True)
    pdf.ln(4)

    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(30, 6, "Student Name:", 0, 0)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(60, 6, str(row.student_name), 0, 1)

    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(30, 6, "Invoice ID:", 0, 0)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(60, 6, str(row.id), 0, 1)

    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(30, 6, "Date:", 0, 0)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(60, 6, created_at_text, 0, 1)

    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(30, 6, "Status:", 0, 0)
    pdf.set_font("Helvetica", "B", 10)
    if status_value.lower() == "paid":
        pdf.set_text_color(40, 167, 69)
    elif status_value.lower() == "awaiting_confirmation":
        pdf.set_text_color(253, 126, 20)
    else:
        pdf.set_text_color(220, 53, 69)
    pdf.cell(60, 6, str(status_value).replace("_", " ").upper(), 0, 1)
    
    pdf.set_text_color(0, 0, 0)
    pdf.ln(10)

    # 3. Structured Table
    pdf.set_font("Helvetica", "B", 11)
    pdf.set_fill_color(240, 240, 240)
    pdf.set_draw_color(200, 200, 200)
    
    w_no = 15
    w_desc = 115
    w_qty = 20
    w_price = 40
    
    pdf.cell(w_no, 8, "No.", border=1, fill=True, align="C")
    pdf.cell(w_desc, 8, "Description", border=1, fill=True, align="C")
    pdf.cell(w_qty, 8, "Qty", border=1, fill=True, align="C")
    pdf.cell(w_price, 8, "Price", border=1, fill=True, align="C", ln=True)

    pdf.set_font("Helvetica", "", 11)
    pdf.cell(w_no, 10, "1", border=1, align="C")
    pdf.cell(w_desc, 10, f" {str(row.course_name)}", border=1)
    pdf.cell(w_qty, 10, "1", border=1, align="C")
    pdf.cell(w_price, 10, amount_str, border=1, align="R", ln=True)

    # 4. Footer with Total Amount and Bank Transfer details
    pdf.ln(5)
    
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(w_no + w_desc + w_qty, 10, "Total Amount: ", align="R", border=0)
    pdf.cell(w_price, 10, f"{amount_str} Baht", align="R", border=0, ln=True)

    pdf.ln(20)

    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 6, "Payment Details (Bank Transfer):", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 6, "Bank: Kasikorn Bank (KBank)", ln=True)
    pdf.cell(0, 6, "Account Name: Ryota School", ln=True)
    pdf.cell(0, 6, "Account Number: 123-4-56789-0", ln=True)
    
    pdf.ln(15)
    pdf.set_text_color(120, 120, 120)
    pdf.set_font("Helvetica", "I", 9)
    pdf.multi_cell(0, 5, "Please include your Invoice ID in the transfer notes. "
                         "After payment, the status will be updated upon staff confirmation.")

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

    invoice = await session.scalar(select(Invoice).where(Invoice.enrollment_id == enrollment_id))
    
    if invoice and invoice.status == InvoiceStatus.paid:
        # พ่น Error 400 กลับไป เดี๋ยว Frontend จะเอา detail ตรงนี้ไปขึ้น Popup สีแดงเอง
        raise HTTPException(
            status_code=400, 
            detail="Cannot delete this enrollment because the student has already paid."
        )

    # ถ้าบิลยังเป็น pending หรือ awaiting_confirmation ก็ให้ลบทิ้งไปพร้อมกันได้เลย (Cascade ทำงานปกติ)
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

    # Calculate total revenue
    total_revenue = await session.scalar(
        select(func.sum(Invoice.amount)).where(Invoice.status == InvoiceStatus.paid)
    )
    total_revenue = int(total_revenue or 0)

    # Calculate pending revenue
    pending_revenue = await session.scalar(
        select(func.sum(Invoice.amount)).where(Invoice.status.in_([InvoiceStatus.pending, InvoiceStatus.awaiting_confirmation]))
    )
    pending_revenue = int(pending_revenue or 0)

    # Fetch recent invoices
    recent_invoices_stmt = (
        select(
            Invoice.id,
            Invoice.amount,
            Invoice.status,
            Invoice.created_at,
            Student.name.label("student_name"),
        )
        .join(Enrollment, Invoice.enrollment_id == Enrollment.id)
        .join(Student, Enrollment.student_id == Student.id)
        .order_by(Invoice.id.desc())
        .limit(5)
    )
    recent_invoices_data = await session.execute(recent_invoices_stmt)
    
    recent_invoices = []
    for row in recent_invoices_data.all():
        status_value = row.status.value if hasattr(row.status, "value") else str(row.status)
        recent_invoices.append({
            "id": row.id,
            "student_name": row.student_name,
            "amount": row.amount,
            "status": status_value,
            "created_at": row.created_at,
        })

    # Get invoice breakdown by status
    invoice_status_data = await session.execute(
        select(Invoice.status, func.count()).select_from(Invoice).group_by(Invoice.status)
    )
    
    invoice_breakdown_dict = {}
    for row in invoice_status_data.all():
        status_value = row[0].value if hasattr(row[0], "value") else str(row[0])
        invoice_breakdown_dict[status_value] = row[1]
    
    # Ensure all statuses are present (even with 0 count)
    invoice_breakdown = [
        {"status": "pending", "count": invoice_breakdown_dict.get("pending", 0)},
        {"status": "awaiting_confirmation", "count": invoice_breakdown_dict.get("awaiting_confirmation", 0)},
        {"status": "paid", "count": invoice_breakdown_dict.get("paid", 0)},
    ]

    # Get course-level analytics with revenue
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
        
        # Calculate course revenue (sum of paid invoices for this course)
        course_revenue = await session.scalar(
            select(func.sum(Invoice.amount))
            .join(Enrollment, Invoice.enrollment_id == Enrollment.id)
            .where(
                (Enrollment.course_id == course_id) & 
                (Invoice.status == InvoiceStatus.paid)
            )
        )
        course_revenue = int(course_revenue or 0)
        
        # Calculate utilization percentage
        utilization_percentage = (enrolled_count / max_seats * 100) if max_seats > 0 else 0
        
        courses_analytics.append(
            CourseAnalytics(
                course_id=course_id,
                course_name=course_name,
                total_enrolled=enrolled_count,
                max_seats=max_seats,
                utilization_percentage=round(utilization_percentage, 1),
                course_revenue=course_revenue,
            )
        )

    # Get teacher workload (students per teacher)
    teachers_workload_stmt = (
        select(
            Teacher.id,
            Teacher.full_name,
            func.count(func.distinct(Enrollment.student_id)).label("student_count")
        )
        .join(Course, Teacher.id == Course.teacher_id)
        .join(Enrollment, Course.id == Enrollment.course_id)
        .where(Teacher.is_active == True)
        .group_by(Teacher.id, Teacher.full_name)
        .order_by(Teacher.full_name)
    )
    teachers_workload_data = await session.execute(teachers_workload_stmt)
    
    teachers_analytics = []
    for row in teachers_workload_data.all():
        teachers_analytics.append({
            "teacher_id": row.id,
            "teacher_name": row.full_name,
            "total_students": row.student_count,
        })

    return DashboardStatsOut(
        total_students=total_students or 0,
        total_courses=total_courses or 0,
        total_enrollments=total_enrollments or 0,
        total_revenue=total_revenue,
        pending_revenue=pending_revenue,
        recent_invoices=recent_invoices,
        courses_analytics=courses_analytics,
        invoice_breakdown=invoice_breakdown,
        teachers_analytics=teachers_analytics,
    )