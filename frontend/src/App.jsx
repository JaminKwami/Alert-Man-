import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastContainer } from './components/ui/Toast'
import ProtectedRoute from './components/layout/ProtectedRoute'
import AppShell from './components/layout/AppShell'
import LoginPage from './pages/Login'
import Dashboard from './pages/Dashboard'
import CorrespondenceList from './pages/correspondence/CorrespondenceList'
import CorrespondenceDetail from './pages/correspondence/CorrespondenceDetail'
import NewCorrespondence from './pages/correspondence/NewCorrespondence'
import EditCorrespondence from './pages/correspondence/EditCorrespondence'
import NotificationsPage from './pages/notifications/NotificationsPage'
import DepartmentsPage from './pages/departments/DepartmentsPage'
import StaffPage from './pages/departments/StaffPage'
import StaffGroupsPage from './pages/departments/StaffGroupsPage'
import AlertRecipientsPage from './pages/departments/AlertRecipientsPage'
import UsersPage from './pages/users/UsersPage'
import ReportsPage from './pages/reports/ReportsPage'
import EmailHealthPage from './pages/reports/EmailHealthPage'
import ProfilePage from './pages/profile/ProfilePage'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastContainer />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="correspondence" element={<CorrespondenceList />} />
            <Route path="correspondence/new" element={<NewCorrespondence />} />
            <Route path="correspondence/:id" element={<CorrespondenceDetail />} />
            <Route path="correspondence/:id/edit" element={<EditCorrespondence />} />
            <Route path="calendar" element={<Navigate to="/correspondence?view=calendar" replace />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="departments" element={<DepartmentsPage />} />
            <Route path="departments/staff" element={<StaffPage />} />
            <Route path="departments/staff-groups" element={<StaffGroupsPage />} />
            <Route path="departments/alert-recipients" element={<AlertRecipientsPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="reports/email-health" element={<EmailHealthPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  )
}
