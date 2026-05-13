import { useCallback, useEffect, useMemo, useState } from 'react'

import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import PageCard from '../components/PageCard'
import { useToast } from '../components/useToast'
import { listCourses } from '../services/courses'
import {
  createEnrollment,
  deleteEnrollment,
  getEnrollment,
  listEnrollments,
} from '../services/enrollments'
import { listStudents } from '../services/students'

const initialForm = { student_id: '', course_id: '' }

export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState([])
  const [students, setStudents] = useState([])
  const [courses, setCourses] = useState([])
  const [filters, setFilters] = useState({ student_id: '', course_id: '' })
  const [selectedEnrollment, setSelectedEnrollment] = useState(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form, setForm] = useState(initialForm)
  const { pushToast } = useToast()

  const studentMap = useMemo(
    () => Object.fromEntries(students.map((student) => [student.id, student])),
    [students],
  )
  const courseMap = useMemo(() => Object.fromEntries(courses.map((course) => [course.id, course])), [courses])

  const columns = [
    { key: 'id', label: 'ID' },
    {
      key: 'student_id',
      label: 'Student',
      render: (enrollment) => studentMap[enrollment.student_id]?.name || `#${enrollment.student_id}`,
    },
    {
      key: 'course_id',
      label: 'Course',
      render: (enrollment) => courseMap[enrollment.course_id]?.name || `#${enrollment.course_id}`,
    },
    {
      key: 'enrollment_date',
      label: 'Date',
      render: (enrollment) => new Date(enrollment.enrollment_date).toLocaleString(),
    },
  ]

  const loadReferenceData = useCallback(async () => {
    try {
      const [studentData, courseData] = await Promise.all([listStudents(), listCourses()])
      setStudents(studentData)
      setCourses(courseData)
    } catch (error) {
      pushToast(error.message, 'error')
    }
  }, [pushToast])

  const fetchEnrollments = useCallback(async (overrideFilters, showSpinner = true) => {
    const activeFilters = overrideFilters || filters
    try {
      if (showSpinner) {
        setLoading(true)
      }
      const query = {
        student_id: activeFilters.student_id || undefined,
        course_id: activeFilters.course_id || undefined,
      }
      const data = await listEnrollments(query)
      setEnrollments(data)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      if (showSpinner) {
        setLoading(false)
      }
    }
  }, [filters, pushToast])

  useEffect(() => {
    async function bootstrap() {
      await loadReferenceData()
      await fetchEnrollments({ student_id: '', course_id: '' }, false)
    }
    bootstrap()
  }, [fetchEnrollments, loadReferenceData])

  async function openDetail(enrollmentId) {
    setIsDetailOpen(true)
    setDetailLoading(true)
    setSelectedEnrollment(null)
    try {
      const data = await getEnrollment(enrollmentId)
      setSelectedEnrollment(data)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setDetailLoading(false)
    }
  }

  async function onCreate(event) {
    event.preventDefault()

    if (!form.student_id || !form.course_id) {
      pushToast('Select both student and course', 'error')
      return
    }

    try {
      setSaving(true)
      await createEnrollment({
        student_id: Number(form.student_id),
        course_id: Number(form.course_id),
      })
      pushToast('Enrollment created', 'success')
      setIsModalOpen(false)
      setForm(initialForm)
      await fetchEnrollments(undefined, true)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(enrollmentId) {
    const ok = window.confirm('Delete this enrollment?')
    if (!ok) {
      return
    }

    try {
      await deleteEnrollment(enrollmentId)
      pushToast('Enrollment deleted', 'success')
      if (selectedEnrollment?.id === enrollmentId) {
        setSelectedEnrollment(null)
        setIsDetailOpen(false)
      }
      await fetchEnrollments(undefined, true)
    } catch (error) {
      pushToast(error.message, 'error')
    }
  }

  async function applyFilters(event) {
    event.preventDefault()
    await fetchEnrollments(filters, true)
  }

  return (
    <div className="space-y-5">
      <PageCard
        title="Enrollments"
        subtitle="List/filter/create/delete enrollments and fetch by id"
        actions={
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-stone-700"
          >
            New Enrollment
          </button>
        }
      >
        <form onSubmit={applyFilters} className="mb-4 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
          <input
            type="number"
            min={1}
            placeholder="Filter by student_id"
            value={filters.student_id}
            onChange={(event) => setFilters((current) => ({ ...current, student_id: event.target.value }))}
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none ring-stone-200 transition focus:ring"
          />
          <input
            type="number"
            min={1}
            placeholder="Filter by course_id"
            value={filters.course_id}
            onChange={(event) => setFilters((current) => ({ ...current, course_id: event.target.value }))}
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none ring-stone-200 transition focus:ring"
          />
          <button
            type="submit"
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
          >
            Apply Filters
          </button>
        </form>

        {loading ? (
          <p className="text-sm text-stone-500">Loading enrollments...</p>
        ) : (
          <DataTable
            columns={columns}
            rows={enrollments}
            emptyLabel="No enrollments found"
            actions={(enrollment) => (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openDetail(enrollment.id)}
                  className="rounded-md border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50"
                >
                  Detail
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(enrollment.id)}
                  className="rounded-md border border-rose-300 px-2 py-1 text-xs text-rose-700 hover:bg-rose-50"
                >
                  Delete
                </button>
              </div>
            )}
          />
        )}
      </PageCard>

      <Modal
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title="Enrollment Detail"
        footer={
          <button
            type="button"
            onClick={() => setIsDetailOpen(false)}
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
          >
            Close
          </button>
        }
      >
        {detailLoading ? (
          <p className="text-sm text-stone-500">Loading enrollment...</p>
        ) : selectedEnrollment ? (
          <dl className="grid gap-3 text-sm text-stone-700 md:grid-cols-4">
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">ID</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedEnrollment.id}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Student</dt>
              <dd className="mt-1 font-medium text-stone-900">
                {studentMap[selectedEnrollment.student_id]?.name || selectedEnrollment.student_id}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Course</dt>
              <dd className="mt-1 font-medium text-stone-900">
                {courseMap[selectedEnrollment.course_id]?.name || selectedEnrollment.course_id}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Date</dt>
              <dd className="mt-1 font-medium text-stone-900">
                {new Date(selectedEnrollment.enrollment_date).toLocaleString()}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-stone-500">Select Detail on a row to load one enrollment.</p>
        )}
      </Modal>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Enrollment"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="enrollment-form"
              disabled={saving}
              className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <form id="enrollment-form" onSubmit={onCreate} className="space-y-3">
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Student</span>
            <select
              value={form.student_id}
              onChange={(event) => setForm((current) => ({ ...current, student_id: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            >
              <option value="">Select student</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Course</span>
            <select
              value={form.course_id}
              onChange={(event) => setForm((current) => ({ ...current, course_id: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            >
              <option value="">Select course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name} (max {course.max_seats})
                </option>
              ))}
            </select>
          </label>
        </form>
      </Modal>
    </div>
  )
}
