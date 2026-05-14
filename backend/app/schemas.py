from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .models import UserRole


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1)

    @field_validator("username", mode="before")
    @classmethod
    def strip_username(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole
    username: str


class CurrentUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    role: UserRole


class UserCreate(BaseModel):
    username: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1)
    role: UserRole

    @field_validator("username", mode="before")
    @classmethod
    def strip_username(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str


class StudentCreate(BaseModel):
    name: str = Field(..., min_length=1)
    phone: str = Field(..., min_length=1)
    nickname: Optional[str] = Field(None)
    dob: Optional[date] = Field(None)
    gender: Optional[str] = Field(None)
    nationality: Optional[str] = Field(None)
    current_school: Optional[str] = Field(None)
    occupation: Optional[str] = Field(None)

    @field_validator("name", "phone", mode="before")
    @classmethod
    def strip_whitespace(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("name", "phone")
    @classmethod
    def not_empty_after_strip(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("must not be empty")
        return value


class StudentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1)
    phone: Optional[str] = Field(None, min_length=1)
    nickname: Optional[str] = Field(None)
    dob: Optional[date] = Field(None)
    gender: Optional[str] = Field(None)
    nationality: Optional[str] = Field(None)
    current_school: Optional[str] = Field(None)
    occupation: Optional[str] = Field(None)

    @field_validator("name", "phone", mode="before")
    @classmethod
    def strip_whitespace(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("name", "phone")
    @classmethod
    def not_empty_after_strip(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and (not value or not value.strip()):
            raise ValueError("must not be empty")
        return value


class StudentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    phone: str
    nickname: Optional[str] = None
    dob: Optional[date] = None
    gender: Optional[str] = None
    nationality: Optional[str] = None
    current_school: Optional[str] = None
    occupation: Optional[str] = None


class CourseCreate(BaseModel):
    name: str = Field(..., min_length=1)
    price: int = Field(..., ge=0)
    max_seats: int = Field(..., ge=0)
    teacher_id: int = Field(..., gt=0)


class CourseUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1)
    price: Optional[int] = Field(None, ge=0)
    max_seats: Optional[int] = Field(None, ge=0)
    teacher_id: Optional[int] = Field(None, gt=0)


class CourseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    price: int
    max_seats: int
    teacher_id: int


class EnrollmentCreate(BaseModel):
    student_id: int = Field(..., gt=0)
    course_id: int = Field(..., gt=0)


class EnrollmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    student_id: int
    course_id: int
    enrollment_date: datetime


class CourseAnalytics(BaseModel):
    """Course-level analytics for dashboard"""
    course_id: int
    course_name: str
    total_enrolled: int
    max_seats: int
    utilization_percentage: float
    course_revenue: int


class RecentInvoice(BaseModel):
    id: int
    student_name: str
    amount: int
    status: str
    created_at: datetime


class InvoiceBreakdown(BaseModel):
    """Invoice status breakdown for dashboard"""
    status: str
    count: int


class TeacherAnalytics(BaseModel):
    """Teacher workload analytics for dashboard"""
    teacher_id: int
    teacher_name: str
    total_students: int


class DashboardStatsOut(BaseModel):
    """Response schema for dashboard statistics"""
    model_config = ConfigDict(from_attributes=True)

    total_students: int
    total_courses: int
    total_enrollments: int
    total_revenue: int
    pending_revenue: int
    recent_invoices: list[RecentInvoice]
    courses_analytics: list[CourseAnalytics]
    invoice_breakdown: list[InvoiceBreakdown]
    teachers_analytics: list[TeacherAnalytics]


class TeacherCreate(BaseModel):
    user_id: int
    full_name: str = Field(..., min_length=1)
    nickname: Optional[str] = Field(None)
    phone: Optional[str] = Field(None)
    specialty: Optional[str] = Field(None)
    bio: Optional[str] = Field(None)
    is_active: bool = True


class TeacherUpdate(BaseModel):
    user_id: Optional[int] = Field(None)
    full_name: Optional[str] = Field(None, min_length=1)
    nickname: Optional[str] = Field(None)
    phone: Optional[str] = Field(None)
    specialty: Optional[str] = Field(None)
    bio: Optional[str] = Field(None)
    is_active: Optional[bool] = Field(None)


class TeacherOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    full_name: str
    nickname: Optional[str] = None
    phone: Optional[str] = None
    specialty: Optional[str] = None
    bio: Optional[str] = None
    is_active: bool
