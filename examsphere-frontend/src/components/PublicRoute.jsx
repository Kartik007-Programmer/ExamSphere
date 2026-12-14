import { Navigate, Outlet } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import { getHomeRoute } from '../utils/constants'

/** For /login and /register: signed-in users are sent to their dashboard instead. */
export default function PublicRoute() {
  const { isAuthenticated, role } = useAuth()
  return isAuthenticated ? <Navigate to={getHomeRoute(role)} replace /> : <Outlet />
}
