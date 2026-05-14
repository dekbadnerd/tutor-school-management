import { useCallback, useEffect, useState } from 'react'

import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import PageCard from '../components/PageCard'
import { useAuth } from '../components/useAuth'
import { useToast } from '../components/useToast'
import {
  createTeacher,
  createUser,
  deleteTeacher,
  getTeacher,
  listTeacherUsers,
  listTeachers,
  updateTeacher,
} from '../services/teachers'

const initialForm = {
  full_name: '',
  nickname: '',
  phone: '',
  specialty: '',
  bio: '',
  is_active: true,
  user_id: '',
}

export default function TeachersPage() {
  const { role } = useAuth()
  const isAdmin = role === 'admin'
  const [teachers, setTeachers] = useState([])
  const [teacherUsers, setTeacherUsers] = useState([])
  const [selectedTeacher, setSelectedTeacher] = useState(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false)
  const [accountSaving, setAccountSaving] = useState(false)
  const [accountForm, setAccountForm] = useState({ username: '', password: '' })
  const [editTarget, setEditTarget] = useState(null)
  const [form, setForm] = useState(initialForm)
  const { pushToast } = useToast()

  const columns = [
    { key: 'full_name', label: 'Full Name' },
    { key: 'nickname', label: 'Nickname' },
    { key: 'specialty', label: 'Specialty' },
    { key: 'phone', label: 'Phone' },
    {
      key: 'is_active',
      label: 'Status',
      render: (val) => {
        const isActive = typeof val === 'object' && val !== null ? val.is_active === true : val === true;
        
        return (
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
              isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}
          >
            {isActive ? 'Active' : 'Inactive'}
          </span>
        )
      },
    },
  ]

  const fetchTeachers = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true)
      const data = await listTeachers()
      setTeachers(data)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      if (showSpinner) setLoading(false)
    }
  }, [pushToast])

  const fetchTeacherUsers = useCallback(async () => {
    try {
      const data = await listTeacherUsers()
      setTeacherUsers(data)
    } catch (error) {
      pushToast(error.message, 'error')
    }
  }, [pushToast])

  useEffect(() => {
    queueMicrotask(() => {
      fetchTeachers(false)
      fetchTeacherUsers()
    })
  }, [fetchTeachers, fetchTeacherUsers])

  function openCreateModal() {
    setEditTarget(null)
    setForm(initialForm)
    setIsModalOpen(true)
  }

  function openEditModal(teacher) {
    setEditTarget(teacher)
    setForm({
      full_name: teacher.full_name || '',
      nickname: teacher.nickname || '',
      phone: teacher.phone || '',
      specialty: teacher.specialty || '',
      bio: teacher.bio || '',
      is_active: teacher.is_active === true, // Ensure boolean true/false
      user_id: teacher.user_id || '',
    })
    setIsModalOpen(true)
  }

  async function openDetail(teacherId) {
    setIsDetailOpen(true)
    setDetailLoading(true)
    setSelectedTeacher(null)
    try {
      const data = await getTeacher(teacherId)
      setSelectedTeacher(data)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setDetailLoading(false)
    }
  }

  async function onSave(event) {
    event.preventDefault()
    const full_name = form.full_name.trim()

    if (!full_name) {
      pushToast('Full name is required', 'error')
      return
    }

    try {
      setSaving(true)
      
      // Build payload - ALWAYS include is_active as explicit boolean
      const payload = {
        full_name,
        nickname: form.nickname && form.nickname.trim() ? form.nickname : null,
        phone: form.phone && form.phone.trim() ? form.phone : null,
        specialty: form.specialty && form.specialty.trim() ? form.specialty : null,
        bio: form.bio && form.bio.trim() ? form.bio : null,
        is_active: form.is_active === true, // Ensure it's exactly true or false
      }

      if (editTarget) {
        // Update existing teacher
        await updateTeacher(editTarget.id, payload)
        pushToast('Teacher updated', 'success')
      } else {
        // Create new teacher
        payload.user_id = parseInt(form.user_id, 10) || 3
        await createTeacher(payload)
        pushToast('Teacher created', 'success')
      }
      
      // Reset form and close modal BEFORE fetching new data
      setForm(initialForm)
      setIsModalOpen(false)
      
      // Fetch fresh data from server
      await fetchTeachers(true)
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function onAccountSave(event) {
    event.preventDefault()
    if (!accountForm.username.trim() || !accountForm.password) {
      pushToast('Username and password are required', 'error')
      return
    }

    try {
      setAccountSaving(true)
      await createUser({
        username: accountForm.username.trim(),
        password: accountForm.password,
        role: 'teacher',
      })
      pushToast('User account created', 'success')
      setIsAccountModalOpen(false)
      setAccountForm({ username: '', password: '' })
      await fetchTeacherUsers()
    } catch (error) {
      pushToast(error.message, 'error')
    } finally {
      setAccountSaving(false)
    }
  }

  async function onDelete(teacherId) {
    const ok = window.confirm('Delete this teacher?')
    if (!ok) return

    try {
      await deleteTeacher(teacherId)
      pushToast('Teacher deleted', 'success')
      if (selectedTeacher?.id === teacherId) {
        setSelectedTeacher(null)
        setIsDetailOpen(false)
      }
      await fetchTeachers(true)
    } catch (error) {
      pushToast(error.message, 'error')
    }
  }

  return (
    <div className="space-y-5">
      <PageCard
        title="Teachers"
        subtitle="Manage teacher profiles"
        actions={
          isAdmin && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsAccountModalOpen(true)}
                className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-stone-700"
              >
                New Teacher
              </button>
            </div>
          )
        }
      >
        {loading ? (
          <p className="text-sm text-stone-500">Loading teachers...</p>
        ) : (
          <DataTable
            columns={columns}
            rows={teachers}
            emptyLabel="No teachers yet"
            actions={(teacher) => (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openDetail(teacher.id)}
                  className="rounded-md border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50"
                >
                  Detail
                </button>
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditModal(teacher)}
                      className="rounded-md border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(teacher.id)}
                      className="rounded-md border border-rose-300 px-2 py-1 text-xs text-rose-700 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            )}
          />
        )}
      </PageCard>

      <Modal
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title="Teacher Detail"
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
          <p className="text-sm text-stone-500">Loading teacher...</p>
        ) : selectedTeacher ? (
          <dl className="grid gap-3 text-sm text-stone-700 md:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Full Name</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedTeacher.full_name}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Nickname</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedTeacher.nickname || '-'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Phone</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedTeacher.phone || '-'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-stone-500">Specialty</dt>
              <dd className="mt-1 font-medium text-stone-900">{selectedTeacher.specialty || '-'}</dd>
            </div>
            <div className="md:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-stone-500">Bio</dt>
              <dd className="mt-1 font-medium text-stone-900 whitespace-pre-wrap">{selectedTeacher.bio || '-'}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-stone-500">Select Detail on a row to load one teacher.</p>
        )}
      </Modal>

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editTarget ? 'Edit Teacher' : 'Create Teacher'}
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
              form="teacher-form"
              disabled={saving}
              className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        <form id="teacher-form" onSubmit={onSave} className="space-y-3">
          {!editTarget && (
             <label className="block text-sm">
               <span className="mb-1 block text-stone-600">User *</span>
               <select
                 required
                 value={form.user_id || ''}
                 onChange={(e) => setForm((curr) => ({ ...curr, user_id: e.target.value }))}
                 className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring bg-white"
               >
                 <option value="">Select a User...</option>
                 {teacherUsers.map((u) => (
                   <option key={u.id} value={u.id}>{u.username}</option>
                 ))}
               </select>
             </label>
          )}
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Full Name *</span>
            <input
              required
              value={form.full_name}
              onChange={(e) => setForm((curr) => ({ ...curr, full_name: e.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Nickname</span>
            <input
              value={form.nickname}
              onChange={(e) => setForm((curr) => ({ ...curr, nickname: e.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Phone</span>
            <input
              value={form.phone}
              onChange={(e) => setForm((curr) => ({ ...curr, phone: e.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Specialty</span>
            <input
              value={form.specialty}
              onChange={(e) => setForm((curr) => ({ ...curr, specialty: e.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Bio</span>
            <textarea
              value={form.bio}
              onChange={(e) => setForm((curr) => ({ ...curr, bio: e.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
              rows={3}
            />
          </label>
          <div className="block text-sm mt-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((curr) => ({ ...curr, is_active: e.target.checked }))}
                className="rounded border-stone-300 text-stone-900 focus:ring-stone-900"
              />
              <span className={`text-sm font-medium ${form.is_active ? 'text-emerald-600' : 'text-rose-600'}`}>
                {form.is_active ? 'Active' : 'Inactive'}
              </span>
            </label>
          </div>
        </form>
      </Modal>

      <Modal
        open={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        title="Create Teacher Account"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsAccountModalOpen(false)}
              className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="account-form"
              disabled={accountSaving}
              className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
            >
              {accountSaving ? 'Creating...' : 'Create'}
            </button>
          </>
        }
      >
        <form id="account-form" onSubmit={onAccountSave} className="space-y-3">
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Username *</span>
            <input
              required
              value={accountForm.username}
              onChange={(e) => setAccountForm((curr) => ({ ...curr, username: e.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">Password *</span>
            <input
              required
              type="password"
              value={accountForm.password}
              onChange={(e) => setAccountForm((curr) => ({ ...curr, password: e.target.value }))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none ring-stone-200 transition focus:ring"
            />
          </label>
        </form>
      </Modal>
    </div>
  )
}
