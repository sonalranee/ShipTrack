export const normalizeRole = (role) => {
  if (Array.isArray(role)) {
    for (const value of role) {
      const normalizedArrayRole = normalizeRole(value)

      if (normalizedArrayRole) {
        return normalizedArrayRole
      }
    }

    return ''
  }

  if (role && typeof role === 'object') {
    return normalizeRole(role.authority ?? role.role ?? role.name)
  }

  const normalized = String(role ?? '').trim().toUpperCase()

  if (normalized.includes('ADMIN')) {
    return 'ADMIN'
  }

  if (normalized.includes('USER')) {
    return 'USER'
  }

  return ''
}

export const getDashboardPath = (role) => {
  const normalizedRole = normalizeRole(role)

  if (normalizedRole === 'ADMIN') {
    return '/admin'
  }

  if (normalizedRole === 'USER') {
    return '/my-shipments'
  }

  return '/login'
}

export const getSession = () => {
  const token = localStorage.getItem('token') ?? ''
  const role = normalizeRole(localStorage.getItem('role'))
  const username = localStorage.getItem('username') ?? 'Operator'

  return {
    token,
    role,
    username,
    isAuthenticated: Boolean(role && username),
    isAdmin: role === 'ADMIN',
  }
}

export const storeSession = ({ token, role, username }) => {
  localStorage.setItem('token', token ?? '')
  localStorage.setItem('role', normalizeRole(role))
  localStorage.setItem('username', username ?? 'Operator')
}

export const extractSessionFromAuthResponse = (payload) => {
  const token =
    payload?.token ??
    payload?.accessToken ??
    payload?.jwt ??
    payload?.jwtToken ??
    payload?.data?.token ??
    payload?.data?.accessToken ??
    ''

  const role =
    payload?.role ??
    payload?.roles ??
    payload?.authorities ??
    payload?.user?.role ??
    payload?.user?.roles ??
    ''

  const username =
    payload?.username ??
    payload?.user?.username ??
    payload?.email ??
    payload?.user?.email ??
    'Operator'

  return {
    token,
    role: normalizeRole(role),
    username,
  }
}

export const clearSession = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('role')
  localStorage.removeItem('username')
}
