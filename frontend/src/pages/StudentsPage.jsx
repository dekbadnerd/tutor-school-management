import { useCallback, useEffect, useState } from 'react'

import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import PageCard from '../components/PageCard'
import { useToast } from '../components/useToast'
import {
  createStudent,
  deleteStudent,
  getStudent,
  listStudents,
  updateStudent,
} from '../services/students'

const initialForm = {
  name: '',
  phone: '',
  nickname: '',
  dob: '',
  gender: '',
  nationality: '',
  current_school: '',
  occupation: '',
  grade_level: '',
  parent_name: '',
  parent_phone: '',
}

export default function StudentsPage() {
  const [students, setStudents] = useState([])
  const [selectedStudent, setSelectedStudent] = useState(null)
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
    { key: 'nickname', label: 'Nickname' },
    { key: 'phone', label: 'Phone' },
  ]

  const fetchStudents = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) {
        setLoading(true)
      }
      const data = await listStudents()
      setStudents(data)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      if (showSpinner) {
        setLoading(false)
      }
    }
  }, [pushToast])

  useEffect(() => {
    queueMicrotask(() => {
      fetchStudents(false)
    })
  }, [fetchStudents])

  function openCreateModal() {
    setEditTarget(null)
    setForm(initialForm)
    setIsModalOpen(true)
  }

  function openEditModal(student) {
    setEditTarget(student)
    setForm({
      name: student.name || '',
      phone: student.phone || '',
      nickname: student.nickname || '',
      dob: student.dob || '',
      gender: student.gender || '',
      nationality: student.nationality || '',
      current_school: student.current_school || '',
      occupation: student.occupation || '',
      grade_level: student.grade_level || '',
      parent_name: student.parent_name || '',
      parent_phone: student.parent_phone || '',
    })
    setIsModalOpen(true)
  }

  async function openDetail(studentId) {
    setIsDetailOpen(true)
    setDetailLoading(true)
    setSelectedStudent(null)
    try {
      const data = await getStudent(studentId)
      setSelectedStudent(data)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setDetailLoading(false)
    }
  }

  async function onSave(event) {
    event.preventDefault()

    const name = form.name.trim()
    const phone = form.phone.trim()

    if (!name || !phone) {
      pushToast('Name and phone are required', 'error')
      return
    }

    try {
      setSaving(true)
      const payload = { ...form, name, phone }
      
      // Clean up empty strings for optional fields
      Object.keys(payload).forEach(key => {
        if (payload[key] === '') {
          payload[key] = null
        }
      })

      if (editTarget) {
        await updateStudent(editTarget.id, payload)
        pushToast('Student updated', 'success')
      } else {
        await createStudent(payload)
        pushToast('Student created', 'success')
      }
      setIsModalOpen(false)
      setForm(initialForm)
      await fetchStudents(true)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(studentId) {
    const ok = window.confirm('Delete this student?')
    if (!ok) {
      return
    }

    try {
      await deleteStudent(studentId)
      pushToast('Student deleted', 'success')
      if (selectedStudent?.id === studentId) {
        setSelectedStudent(null)
        setIsDetailOpen(false)
      }
      await fetchStudents(true)
    } catch (error) {
      pushToast(error.message, 'error')
    }
  }

  return (
    <div className="space-y-5">
      <PageCard
        title="Students"
        subtitle="Manage student profiles and details"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-stone-700"
          >
            New Student
          </button>
        }
      >
        {loading ? (
          <p className="text-sm text-stone-500">Loading students...</p>
        ) : (
          <DataTable
            columns={columns}
            rows={students}
            emptyLabel="No students yet"
            actions={(student) => (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openDetail(student.id)}
                  className="rounded-md border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50"
                >
                  Detail
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(student)}
                  className="rounded-md border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(student.id)}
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
        title="Student Detail"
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
          <p className="text-sm text-stone-500">Loading student...</p>
        ) : selectedStudent ? (
          <dl className="grid gap-3 text-sm text-stone-700 md:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">ID</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.id}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Name</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.name}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Nickname</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.nickname || '-'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Phone</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.phone}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">DOB</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.dob || '-'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Gender</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.gender || '-'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Nationality</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.nationality || '-'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Current School</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.current_school || '-'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Grade Level</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.grade_level || '-'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Occupation</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.occupation || '-'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Parent Name</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.parent_name || '-'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Parent Phone</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedStudent.parent_phone || '-'}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-stone-500">Select Detail on a row to load one student.</p>
        )}
      </Modal>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editTarget ? 'Edit Student' : 'Create Student'}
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
              form="student-form"
              disabled={saving}
              className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <form id="student-form" onSubmit={onSave} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Name *</span>
            <input
              required
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Nickname</span>
            <input
              value={form.nickname}
              onChange={(event) => setForm((current) => ({ ...current, nickname: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Phone *</span>
            <input
              required
              value={form.phone}
              onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Date of Birth</span>
            <input
              type="date"
              value={form.dob}
              onChange={(event) => setForm((current) => ({ ...current, dob: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Gender</span>
            <select
              value={form.gender}
              onChange={(event) => setForm((current) => ({ ...current, gender: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring bg-white"
            >
              <option value="">Select Gender...</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Nationality</span>
            <input
              value={form.nationality}
              onChange={(event) => setForm((current) => ({ ...current, nationality: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Current School</span>
            <input
              value={form.current_school}
              onChange={(event) => setForm((current) => ({ ...current, current_school: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Grade Level</span>
            <input
              value={form.grade_level}
              onChange={(event) => setForm((current) => ({ ...current, grade_level: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Occupation</span>
            <input
              value={form.occupation}
              onChange={(event) => setForm((current) => ({ ...current, occupation: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Parent Name</span>
            <input
              value={form.parent_name}
              onChange={(event) => setForm((current) => ({ ...current, parent_name: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Parent Phone</span>
            <input
              value={form.parent_phone}
              onChange={(event) => setForm((current) => ({ ...current, parent_phone: event.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
        </form>
      </Modal>
    </div>
  )
}
