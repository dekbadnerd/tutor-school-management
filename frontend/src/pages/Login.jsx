import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { useToast } from '../components/useToast'
import { useAuth } from '../components/useAuth'

export default function LoginPage() {
  const navigate = useNavigate()
  const { pushToast } = useToast()
  const { isAuthenticated, login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)

    try {
      await login(username.trim(), password)
      pushToast('Signed in successfully', 'success')
      navigate('/dashboard', { replace: true })
    } catch (error) {
      pushToast(error.message || 'Login failed', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <p className="font-heading text-2xl text-stone-900">Tutor School</p>
        <p className="mt-1 text-sm text-stone-500">Sign in to continue</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block space-y-1">
            <span className="text-sm text-stone-700">Username</span>
            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none ring-stone-900/20 transition focus:ring"
              placeholder="Enter your username"
              autoComplete="username"
              required
            />
          </label>

          <label className="block space-y-1">
            <span className="text-sm text-stone-700">Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none ring-stone-900/20 transition focus:ring"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}