import { useEffect } from 'react'
import { Link, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  Bot,
  ClipboardList,
  FileCheck,
  FileText,
  Files,
  GraduationCap,
  LayoutDashboard,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react'
import { DashboardLayout, PublicLayout } from './components/Layout'
import type { SidebarLink } from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import { Button, Card } from './components/ui'

/* Public pages */
import HomePage from './pages/public/Home'
import AboutPage from './pages/public/About'
import ProgrammesPage from './pages/public/Programmes'
import ProgrammeDetailsPage from './pages/public/ProgrammeDetails'
import ProcessPage from './pages/public/Process'
import EligibilityPage from './pages/public/Eligibility'
import FaqsPage from './pages/public/Faqs'
import ContactPage from './pages/public/Contact'
import RegisterPage from './pages/public/Register'
import LoginPage from './pages/public/Login'
import StaffLoginPage from './pages/public/StaffLogin'
import ResetPasswordPage from './pages/public/ResetPassword'

/* Student portal */
import StudentDashboard from './pages/student/Dashboard'
import StudentProfile from './pages/student/Profile'
import NewApplication from './pages/student/NewApplication'
import ApplicationForm from './pages/student/ApplicationForm'
import ApplicationDocuments from './pages/student/Documents'
import ApplicationPreview from './pages/student/Preview'
import TrackPage from './pages/student/Track'
import NotificationsPage from './pages/student/Notifications'
import AiAssistantPage from './pages/student/AiAssistant'
import StudentEligibilityPage from './pages/student/Eligibility'

/* Officer portal */
import OfficerDashboard from './pages/officer/Dashboard'
import OfficerReview from './pages/officer/Review'
import OfficerApplicationDetails from './pages/officer/ApplicationDetails'
import OfficerDocuments from './pages/officer/Documents'
import OfficerHistoryPage from './pages/officer/History'

/* Admin portal */
import AdminDashboard from './pages/admin/Dashboard'
import AdminProgrammes from './pages/admin/Programmes'
import AdminStudents from './pages/admin/Students'
import AdminStaff from './pages/admin/Staff'
import AdminApplications from './pages/admin/Applications'
import AdminReports from './pages/admin/Reports'
import AdminAuditLogs from './pages/admin/AuditLogs'
import AdminSettings from './pages/admin/Settings'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <Card>
        <h1 className="text-2xl font-extrabold text-navy">Page not found</h1>
        <p className="mt-2 text-sm text-gray-600">
          The page you are looking for does not exist or has moved.
        </p>
        <div className="mt-5">
          <Button to="/">Back to Home</Button>
        </div>
      </Card>
    </div>
  )
}

const STUDENT_LINKS: SidebarLink[] = [
  { to: '/student', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/student/apply', label: 'New Application', icon: <FileText className="h-4 w-4" /> },
  { to: '/student/eligibility', label: 'Eligibility Checker', icon: <GraduationCap className="h-4 w-4" /> },
  { to: '/student/track', label: 'Track Application', icon: <Search className="h-4 w-4" /> },
  { to: '/student/notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
  { to: '/student/ai', label: 'Admitra AI', icon: <Bot className="h-4 w-4" /> },
  { to: '/student/profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
]

const OFFICER_LINKS: SidebarLink[] = [
  { to: '/officer', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/officer/review', label: 'Application Review', icon: <ClipboardList className="h-4 w-4" /> },
  { to: '/officer/documents', label: 'Document Verification', icon: <FileCheck className="h-4 w-4" /> },
  { to: '/officer/history', label: 'Review History', icon: <ScrollText className="h-4 w-4" /> },
]

const ADMIN_LINKS: SidebarLink[] = [
  { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: '/admin/programmes', label: 'Programmes', icon: <GraduationCap className="h-4 w-4" /> },
  { to: '/admin/applications', label: 'Applications', icon: <Files className="h-4 w-4" /> },
  { to: '/admin/students', label: 'Students', icon: <Users className="h-4 w-4" /> },
  { to: '/admin/staff', label: 'Staff', icon: <ShieldCheck className="h-4 w-4" /> },
  { to: '/admin/reports', label: 'Reports & Analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: <ScrollText className="h-4 w-4" /> },
  { to: '/admin/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
]

function StudentLayout() {
  return (
    <DashboardLayout title="Student Portal" links={STUDENT_LINKS}>
      <Outlet />
    </DashboardLayout>
  )
}

function OfficerLayout() {
  return (
    <DashboardLayout title="Admission Officer Portal" links={OFFICER_LINKS}>
      <Outlet />
    </DashboardLayout>
  )
}

function AdminLayout() {
  return (
    <DashboardLayout title="Administration" links={ADMIN_LINKS}>
      <Outlet />
    </DashboardLayout>
  )
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="programmes" element={<ProgrammesPage />} />
          <Route path="programmes/:id" element={<ProgrammeDetailsPage />} />
          <Route path="process" element={<ProcessPage />} />
          <Route path="eligibility" element={<EligibilityPage />} />
          <Route path="faqs" element={<FaqsPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="staff-login" element={<StaffLoginPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route
          path="student"
          element={
            <ProtectedRoute roles={['student']}>
              <StudentLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboard />} />
          <Route path="profile" element={<StudentProfile />} />
          <Route path="apply" element={<NewApplication />} />
          <Route path="eligibility" element={<StudentEligibilityPage />} />
          <Route path="apply/:id" element={<ApplicationForm />} />
          <Route path="apply/:id/documents" element={<ApplicationDocuments />} />
          <Route path="apply/:id/preview" element={<ApplicationPreview />} />
          <Route path="track" element={<TrackPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="ai" element={<AiAssistantPage />} />
        </Route>

        <Route
          path="officer"
          element={
            <ProtectedRoute roles={['officer', 'admin']}>
              <OfficerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<OfficerDashboard />} />
          <Route path="review" element={<OfficerReview />} />
          <Route path="review/:id" element={<OfficerApplicationDetails />} />
          <Route path="documents" element={<OfficerDocuments />} />
          <Route path="history" element={<OfficerHistoryPage />} />
        </Route>

        <Route
          path="admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="programmes" element={<AdminProgrammes />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="staff" element={<AdminStaff />} />
          <Route path="applications" element={<AdminApplications />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="audit-logs" element={<AdminAuditLogs />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route
          path="*"
          element={
            <div className="mx-auto max-w-xl px-4 py-16">
              <Card>
                <h1 className="text-2xl font-extrabold text-navy">Page not found</h1>
                <p className="mt-2 text-sm text-gray-600">
                  The page you are looking for does not exist.
                </p>
                <div className="mt-5">
                  <Link to="/" className="text-sm font-semibold text-brand-deep underline">
                    Back to Home
                  </Link>
                </div>
              </Card>
            </div>
          }
        />
      </Routes>
    </>
  )
}
