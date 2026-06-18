import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './layout'
import LoginAdmin from './pages/admin/Login'
import RegisterAdmin from './pages/admin/Register'
import MeAdmin from './pages/admin/me/MeAdmin'
import LoginStudent from './pages/students/Login'
import SignupStudent from './pages/students/Signup'
import VerifyStudent from './pages/students/Verifiy'
import MeStudent from './pages/students/me/Me'
import EditMeStudent from './pages/students/me/[id]/Edit'
import EditScoreStudent from './pages/scores/[id]/edit/Edit'
import ShowSchool from './pages/schools/[id]/Show'
import ShowRegistration from './pages/registrations/[id]/Show'
import IndexRegistration from './pages/registrations/index'
import IndexPathway from './pages/pathways/Index'
import CreatePathway from './pages/pathways/create/Create'
import EditPathway from './pages/pathways/[id]/edit/Edit'
import IndexSchool from './pages/schools/Index'
import CreateSchool from './pages/schools/create/Create'
import EditSchool from './pages/schools/[id]/edit/Edit'
import IndexStudents from './pages/students/Index'
import IndexScore from './pages/scores/Index'
import Aboutus from './pages/about/Aboutus'
import DashboardStats from './pages/dashboard/stats'
import { getAuthRole, getAuthToken } from '@/services/api'
import Welcome from './Welcome'

function ProtectedRoute({ children, allowedRoles = [] }) {
  const token = getAuthToken()

  if (!token) {
    return <Navigate to="/admin/login" replace />
  }

  if (allowedRoles.length > 0) {
    const role = getAuthRole()
    if (!role || !allowedRoles.includes(role)) {
      return <Navigate to="/admin/login" replace />
    }
  }

  return children
}

function RoleLanding() {
  const role = getAuthRole()

  if (role === 'siswa') {
    return <Navigate to="/students/me" replace />
  }

  return <Navigate to="/registrations" replace />
}

function Home() {
  const token = getAuthToken()

  if (!token) {
    return <Welcome />
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "administrator", "siswa"]}>
      <Layout />
    </ProtectedRoute>
  )
}

function App() {
  return (
    <Routes>
      {/* Admin Routes */}
      <Route path="/admin/login" element={<LoginAdmin />} />
      <Route path="/admin/register" element={<RegisterAdmin />} />

      {/* Student Routes */}
      <Route path="/students/login" element={<LoginStudent />} />
      <Route path="/students/signup" element={<SignupStudent />} />
      <Route path="/students/verify" element={<VerifyStudent />} />

      <Route
        path="/"
        element={<Home />}
      >
        <Route index element={<RoleLanding />} />

        <Route
          path="students/me"
          element={
            <ProtectedRoute allowedRoles={["siswa"]}>
              <MeStudent />
            </ProtectedRoute>
          }
        />
        <Route
          path="students/me/:id/edit"
          element={
            <ProtectedRoute allowedRoles={["siswa"]}>
              <EditMeStudent />
            </ProtectedRoute>
          }
        />
        <Route
          path="scores/:id/edit"
          element={
            <ProtectedRoute allowedRoles={["siswa"]}>
              <EditScoreStudent />
            </ProtectedRoute>
          }
        />
        <Route
          path="registrations/:id"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator", "siswa"]}>
              <ShowRegistration />
            </ProtectedRoute>
          }
        />

        <Route
          path="admin/me"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <MeAdmin />
            </ProtectedRoute>
          }
        />
        <Route
          path="students"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <IndexStudents />
            </ProtectedRoute>
          }
        />
        <Route
          path="registrations"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <IndexRegistration />
            </ProtectedRoute>
          }
        />
        <Route
          path="pathways"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <IndexPathway />
            </ProtectedRoute>
          }
        />
        <Route
          path="pathways/create"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <CreatePathway />
            </ProtectedRoute>
          }
        />
        <Route
          path="pathways/:id/edit"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <EditPathway />
            </ProtectedRoute>
          }
        />
        <Route
          path="schools"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <IndexSchool />
            </ProtectedRoute>
          }
        />
        <Route
          path="schools/create"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <CreateSchool />
            </ProtectedRoute>
          }
        />
        <Route
          path="schools/:id"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <ShowSchool />
            </ProtectedRoute>
          }
        />
        <Route
          path="schools/:id/edit"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <EditSchool />
            </ProtectedRoute>
          }
        />
        <Route
          path="scores"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <IndexScore />
            </ProtectedRoute>
          }
        />
        <Route
          path="about"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <Aboutus />
            </ProtectedRoute>
          }
        />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin", "administrator"]}>
              <DashboardStats />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App