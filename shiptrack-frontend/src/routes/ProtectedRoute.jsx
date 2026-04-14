import { Navigate } from 'react-router-dom'
import { getDashboardPath, getSession, normalizeRole } from '../utils/auth'

function ProtectedRoute({ children, role }) {
  const session = getSession()
  const requiredRole = normalizeRole(role)

  if (!session.isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (requiredRole && session.role !== requiredRole) {
    return <Navigate to={getDashboardPath(session.role)} replace />
  }

  return children
}

export default ProtectedRoute