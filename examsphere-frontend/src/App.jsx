import { Navigate, Route, Routes } from 'react-router-dom'
import useAuth from './hooks/useAuth'
import ProtectedRoute from './components/ProtectedRoute'
import PublicRoute from './components/PublicRoute'
import DashboardLayout from './components/layout/DashboardLayout'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import TeacherDashboard from './pages/teacher/TeacherDashboard'
import ExamQuestionsPage from './pages/teacher/ExamQuestionsPage'
import ExamFormPage from './pages/teacher/ExamFormPage'
import QuestionBankPage from './pages/teacher/QuestionBankPage'
import AIGeneratorPage from './pages/teacher/AIGeneratorPage'
import StudentDashboard from './pages/student/StudentDashboard'
import TakeExamPage from './pages/student/TakeExamPage'
import ResultPage from './pages/student/ResultPage'
import MyResultsPage from './pages/student/MyResultsPage'
import { getHomeRoute, ROLES, ROUTES, STAFF_ROLES } from './utils/constants'

// "/" and unknown URLs -> the user's dashboard, or /login if signed out.
function HomeRedirect() {
  const { isAuthenticated, role } = useAuth()
  return <Navigate to={isAuthenticated ? getHomeRoute(role) : ROUTES.LOGIN} replace />
}

export default function App() {
  return (
    <Routes>
      {/* Public: redirects away if already signed in */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Student area with sidebar + header */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/student/exams" element={<StudentDashboard />} />
          <Route path="/student/results" element={<MyResultsPage />} />
          <Route path="/student/results/:attemptId" element={<ResultPage />} />
        </Route>

        {/* Take Exam is full-screen (no sidebar) to keep the student focused */}
        <Route path="/student/exams/:examId/take" element={<TakeExamPage />} />
      </Route>

      {/* Teacher / Admin area */}
      <Route element={<ProtectedRoute allowedRoles={STAFF_ROLES} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/teacher/exams" element={<TeacherDashboard />} />
          <Route path="/teacher/exams/new" element={<ExamFormPage />} />
          <Route path="/teacher/exams/:examId/edit" element={<ExamFormPage />} />
          <Route path="/teacher/exams/:examId/questions" element={<ExamQuestionsPage />} />
          <Route path="/teacher/questions" element={<QuestionBankPage />} />
          <Route path="/teacher/ai" element={<AIGeneratorPage />} />
        </Route>
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  )
}