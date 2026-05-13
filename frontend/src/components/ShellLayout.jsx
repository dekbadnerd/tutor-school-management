import { NavLink, Outlet } from 'react-router-dom'

import { useAuth } from './useAuth'

export default function ShellLayout() {
  const { role, username, logout } = useAuth()

  const navItems = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/students', label: 'Students' },
    { to: '/teachers', label: 'Teachers' },
    { to: '/courses', label: 'Courses' },
    { to: '/enrollments', label: 'Enrollments' },
    ...(['admin', 'receptionist'].includes(role) ? [{ to: '/invoices', label: 'Invoices' }] : []),
  ]

  return (
    <div className="flex h-screen bg-gray-50 text-stone-800">
      <aside className="fixed inset-y-0 left-0 w-64 bg-stone-900 text-white">
        <div className="flex h-full flex-col gap-6 p-5">
          <div>
            <p className="font-heading text-xl">Tutor School</p>
            <p className="mt-1 text-sm text-stone-300">Management dashboard</p>
          </div>

          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-white/10 text-white'
                      : 'text-stone-200 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto border-t border-white/10 pt-4">
            <p className="text-xs uppercase tracking-wide text-stone-400">Signed in</p>
            <p className="mt-1 text-sm font-medium text-white">{username}</p>
            <p className="text-xs text-stone-400">Role: {role}</p>
            <button
              type="button"
              onClick={logout}
              className="mt-3 w-full rounded-lg border border-white/15 px-3 py-2 text-sm text-stone-100 transition hover:bg-white/5"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 pl-64">
        <main className="h-screen overflow-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
