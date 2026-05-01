import { Navigate, Route, Routes } from 'react-router-dom'

import ShellLayout from './components/ShellLayout'
import { ToastProvider } from './components/ToastProvider'
import CoursesPage from './pages/CoursesPage'
import EnrollmentsPage from './pages/EnrollmentsPage'
import StudentsPage from './pages/StudentsPage'

function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route element={<ShellLayout />}>
          <Route path="/" element={<Navigate to="/students" replace />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/enrollments" element={<EnrollmentsPage />} />
          <Route path="*" element={<Navigate to="/students" replace />} />
        </Route>
      </Routes>
    </ToastProvider>
  )
}

export default App
