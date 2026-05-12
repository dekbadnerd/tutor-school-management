import { NavLink, Outlet } from 'react-router-dom'

const navItems = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/students', label: 'Students' },
  { to: '/courses', label: 'Courses' },
  { to: '/enrollments', label: 'Enrollments' },
]

export default function ShellLayout() {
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
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
