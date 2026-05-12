import { NavLink, Outlet } from 'react-router-dom'

import { useAuth } from './useAuth'

export default function ShellLayout() {
  const { role, username, logout } = useAuth()

  const navItems = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/students', label: 'Students' },
    { to: '/courses', label: 'Courses' },
    { to: '/enrollments', label: 'Enrollments' },
    ...(['admin', 'receptionist'].includes(role) ? [{ to: '/invoices', label: 'Invoices' }] : []),
  ]

  return (
    <div className="min-h-screen bg-stone-100 text-stone-800">
      <div className="mx-auto flex w-full max-w-7xl flex-col p-4 md:flex-row md:gap-5 md:p-6">
        <aside className="md:sticky md:top-6 md:h-[calc(100vh-3rem)] md:w-60 md:shrink-0">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <p className="font-heading text-xl text-stone-900">Tutor School</p>
            <p className="mt-1 text-sm text-stone-500">Management dashboard</p>
            <nav className="mt-6 flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm transition ${
                      isActive
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-6 border-t border-stone-200 pt-4">
              <p className="text-xs uppercase tracking-wide text-stone-500">Signed in</p>
              <p className="mt-1 text-sm font-medium text-stone-800">{username}</p>
              <p className="text-xs text-stone-500">Role: {role}</p>
              <button
                type="button"
                onClick={logout}
                className="mt-3 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700 transition hover:bg-stone-100"
              >
                Logout
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
