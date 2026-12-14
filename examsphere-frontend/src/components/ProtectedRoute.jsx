import { Navigate, Outlet, useLocation } from "react-router-dom"
import useAuth from "../hooks/useAuth"
import { getHomeRoute, ROUTES } from "../utils/constants"

/**
 * Guards routes by authentication and (optionally) role.
 *
 * As a layout route:
 *   <Route element={<ProtectedRoute allowedRoles={["TEACHER", "ADMIN"]} />}>
 *     <Route path="/teacher/exams" element={<TeacherDashboard />} />
 *   </Route>
 *
 * Or wrapping one element:
 *   <ProtectedRoute allowedRoles={["STUDENT"]}><TakeExamPage /></ProtectedRoute>
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, role } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    // Remember the destination so Login can send the user back after signing in.
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getHomeRoute(role)} replace />
  }

  return children ?? <Outlet />
}