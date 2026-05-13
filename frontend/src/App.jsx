import { Navigate, Route, Routes } from 'react-router-dom'

import { AuthProvider } from './components/AuthProvider'
import ProtectedRoute from './components/ProtectedRoute'
import ShellLayout from './components/ShellLayout'
import { ToastProvider } from './components/ToastProvider'
import CoursesPage from './pages/CoursesPage'
import DashboardPage from './pages/DashboardPage'
import EnrollmentsPage from './pages/EnrollmentsPage'
import InvoicesPage from './pages/InvoicesPage'
import LoginPage from './pages/Login'
import StudentsPage from './pages/StudentsPage'
import TeachersPage from './pages/TeachersPage'

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={(
              <ProtectedRoute>
                <ShellLayout />
              </ProtectedRoute>
            )}
          >
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/teachers" element={<TeachersPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/enrollments" element={<EnrollmentsPage />} />
            <Route path="/invoices" element={<InvoicesPage />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App
