import { useEffect } from 'react'
import { startDemoClock } from './demo'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Attendance from './pages/Attendance'
import AttendanceLogs from './pages/AttendanceLogs'
import Library from './pages/Library'
import LibraryLogs from './pages/LibraryLogs'
import Canteen from './pages/Canteen'
import Login from './pages/Login'
import QuizDashboard from './pages/QuizDashboard'

export default function App() {
  useEffect(startDemoClock, [])
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Sidebar />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/attendance-logs" element={<AttendanceLogs />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library-logs" element={<LibraryLogs />} />
          <Route path="/canteen" element={<Canteen />} />
          <Route path="/quiz" element={<QuizDashboard />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
