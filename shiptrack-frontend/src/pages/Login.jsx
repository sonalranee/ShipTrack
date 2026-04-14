import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { loginUser } from '../api/shiptrackApi'
import {
  extractSessionFromAuthResponse,
  getDashboardPath,
  storeSession,
} from '../utils/auth'

function Login() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await loginUser(form)
      const backendError = response?.data?.error

      if (backendError) {
        setError(backendError)
        return
      }

      const session = extractSessionFromAuthResponse(response.data)

      if (!session.role || !session.username) {
        setError('Login response is missing username or role data.')
        return
      }

      storeSession(session)
      navigate(getDashboardPath(session.role), { replace: true })
    } catch (requestError) {
      console.error(requestError)

      if (requestError?.response?.status === 401 || requestError?.response?.status === 403) {
        setError('Invalid username or password.')
        return
      }

      setError('Server error. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a, #1e3a8a)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}>

      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '40px',
        width: '100%',
        maxWidth: '420px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
      }}>

        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{
            width: '56px',
            height: '56px',
            background: '#0f172a',
            borderRadius: '50%',
            margin: '0 auto 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            color: 'white'
          }}>
            🚢
          </div>

          <h2 style={{ margin: 0 }}>Welcome Back</h2>
          <p style={{ color: '#6b7280', fontSize: '14px' }}>
            Sign in to continue to the correct ShipTrack dashboard for your role
          </p>
        </div>

        <form onSubmit={handleSubmit}>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '13px', fontWeight: '600' }}>Username</label>
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="Enter username"
              required
              style={{
                width: '100%',
                padding: '11px',
                marginTop: '6px',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                background: '#f9fafb'
              }}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '13px', fontWeight: '600' }}>Password</label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter password"
              required
              style={{
                width: '100%',
                padding: '11px',
                marginTop: '6px',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                background: '#f9fafb'
              }}
            />
          </div>

          {error && (
            <div style={{
              background: '#fee2e2',
              color: '#b91c1c',
              padding: '10px',
              borderRadius: '8px',
              fontSize: '13px',
              marginBottom: '12px'
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              background: loading ? '#93c5fd' : '#2563eb',
              color: 'white',
              border: 'none',
              padding: '12px',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

        </form>

        <p style={{
          textAlign: 'center',
          marginTop: '18px',
          fontSize: '13px',
          color: '#6b7280'
        }}>
          Don’t have an account?{' '}
          <span
            onClick={() => navigate('/register')}
            style={{ color: '#2563eb', cursor: 'pointer', fontWeight: '600' }}
          >
            Register
          </span>
        </p>

      </div>
    </div>
  )
}

export default Login
