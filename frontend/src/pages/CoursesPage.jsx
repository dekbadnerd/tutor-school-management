import { useCallback, useEffect, useState } from 'react'

import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import PageCard from '../components/PageCard'
import { useToast } from '../components/useToast'
import { createCourse, deleteCourse, getCourse, listCourses, updateCourse } from '../services/courses'
import { listTeachers } from '../services/teachers'

const initialForm = { name: '', price: 0, max_seats: 0, teacher_id: '' }

export default function CoursesPage() {
  const [courses, setCourses] = useState([])
  const [teachersList, setTeachersList] = useState([])
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [form, setForm] = useState(initialForm)
  const { pushToast } = useToast()

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: 'Name' },
    {
      key: 'teacher_id',
      label: 'Teacher',
      render: (course) => {
        const teacher = teachersList.find((t) => t.id === course.teacher_id)
        return teacher ? (teacher.nickname || teacher.full_name) : 'Unknown'
      },
    },
    {
      key: 'price',
      label: 'Price',
      render: (course) => `${course.price.toLocaleString()} Baht`,
    },
    { key: 'max_seats', label: 'Max Seats' },
  ]

  const fetchCourses = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) {
        setLoading(true)
      }
      const data = await listCourses()
      setCourses(data)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      if (showSpinner) {
        setLoading(false)
      }
    }
  }, [pushToast])

  const fetchTeachers = useCallback(async () => {
    try {
      const data = await listTeachers()
      setTeachersList(data)
    } catch (error) {
      pushToast(error.message, 'error')
    }
  }, [pushToast])

  useEffect(() => {
    queueMicrotask(() => {
      fetchCourses(false)
      fetchTeachers()
    })
  }, [fetchCourses, fetchTeachers])

  function openCreateModal() {
    setEditTarget(null)
    setForm(initialForm)
    setIsModalOpen(true)
  }

  function openEditModal(course) {
    setEditTarget(course)
    setForm({
      name: course.name,
      price: course.price,
      max_seats: course.max_seats,
      teacher_id: course.teacher_id || '',
    })
    setIsModalOpen(true)
  }

  async function openDetail(courseId) {
    setIsDetailOpen(true)
    setDetailLoading(true)
    setSelectedCourse(null)
    try {
      const data = await getCourse(courseId)
      setSelectedCourse(data)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setDetailLoading(false)
    }
  }

  async function onSave(event) {
    event.preventDefault()

    const payload = {
      name: form.name.trim(),
      price: Number(form.price),
      max_seats: Number(form.max_seats),
      teacher_id: Number(form.teacher_id),
    }

    if (!payload.name) {
      pushToast('Name is required', 'error')
      return
    }

    if (!payload.teacher_id) {
      pushToast('Teacher is required', 'error')
      return
    }

    if (payload.price < 0 || payload.max_seats < 0) {
      pushToast('Price and max seats must be non-negative', 'error')
      return
    }

    try {
      setSaving(true)
      if (editTarget) {
        await updateCourse(editTarget.id, payload)
        pushToast('Course updated', 'success')
      } else {
        await createCourse(payload)
        pushToast('Course created', 'success')
      }
      setIsModalOpen(false)
      setForm(initialForm)
      await fetchCourses(true)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(courseId) {
    const ok = window.confirm('Delete this course?')
    if (!ok) {
      return
    }

    try {
      await deleteCourse(courseId)
      pushToast('Course deleted', 'success')
      if (selectedCourse?.id === courseId) {
        setSelectedCourse(null)
        setIsDetailOpen(false)
      }
      await fetchCourses(true)
    } catch (error) {
      pushToast(error.message, 'error')
    }
  }

  return (
    <div className="space-y-5">
      <PageCard
        title="Courses"
        subtitle="Manage courses and assigned teachers"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-stone-700"
          >
            New Course
          </button>
        }
      >
        {loading ? (
          <p className="text-sm text-stone-500">Loading courses...</p>
        ) : (
          <DataTable
            columns={columns}
            rows={courses}
            emptyLabel="No courses yet"
            actions={(course) => (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openDetail(course.id)}
                  className="rounded-md border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50"
                >
                  Detail
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(course)}
                  className="rounded-md border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(course.id)}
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
        title="Course Detail"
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
          <p className="text-sm text-stone-500">Loading course...</p>
        ) : selectedCourse ? (
          <dl className="grid gap-3 text-sm text-stone-700 md:grid-cols-4">
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">ID</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedCourse.id}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs uppercase tracking-wide text-stone-500">Name</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedCourse.name}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Teacher</dt>
              <dd className="mt-1 font-medium text-stone-900">
                {teachersList.find((t) => t.id === selectedCourse.teacher_id)?.full_name || 'Unknown'}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Price</dt>
              <dd className="mt-1 font-medium text-stone-900">
                {Number(selectedCourse.price || 0).toLocaleString()} Baht
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Max Seats</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedCourse.max_seats}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-stone-500">Select Detail on a row to load one course.</p>
        )}
      </Modal>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editTarget ? 'Edit Course' : 'Create Course'}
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
              form="course-form"
              disabled={saving}
              className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <form id="course-form" onSubmit={onSave} className="space-y-3">
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Name</span>
            <input
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Teacher</span>
            <select
              value={form.teacher_id}
              onChange={(event) => setForm((current) => ({ ...current, teacher_id: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring bg-white"
            >
              <option value="">Select Teacher...</option>
              {teachersList.map((t) => (
                <option key={t.id} value={t.id}>{t.full_name}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Price</span>
            <input
              type="number"
              min={0}
              value={form.price}
              onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Max Seats</span>
            <input
              type="number"
              min={0}
              value={form.max_seats}
              onChange={(event) => setForm((current) => ({ ...current, max_seats: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
        </form>
      </Modal>
    </div>
  )
}
