import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { registerUser } from '../api/shiptrackApi'

function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '', role: 'ROLE_USER' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      await registerUser(form)
      setSuccess('Account created! Redirecting...')
      setTimeout(() => navigate('/login'), 1500)
    } catch (requestError) {
      console.error(requestError)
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

        {/* HEADER */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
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

          <h2 style={{ margin: 0 }}>Create Account</h2>
          <p style={{ color: '#6b7280', fontSize: '14px' }}>
            Create either an admin workspace or a read-only tracking account
          </p>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit}>

          <div style={{ marginBottom: '14px' }}>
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

          <div style={{ marginBottom: '14px' }}>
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

          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '13px', fontWeight: '600' }}>Role</label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              style={{
                width: '100%',
                padding: '11px',
                marginTop: '6px',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                background: '#f9fafb',
                cursor: 'pointer'
              }}
            >
              <option value="ROLE_USER">User</option>
              <option value="ROLE_ADMIN">Admin</option>
            </select>
          </div>

          {/* ERROR */}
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

          {/* SUCCESS */}
          {success && (
            <div style={{
              background: '#dcfce7',
              color: '#166534',
              padding: '10px',
              borderRadius: '8px',
              fontSize: '13px',
              marginBottom: '12px'
            }}>
              {success}
            </div>
          )}

          {/* BUTTON */}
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
              cursor: 'pointer',
              transition: '0.2s'
            }}
          >
            {loading ? 'Creating...' : 'Create Account'}
          </button>

        </form>

        {/* FOOTER */}
        <p style={{
          textAlign: 'center',
          marginTop: '18px',
          fontSize: '13px',
          color: '#6b7280'
        }}>
          Already have an account?{' '}
          <span
            onClick={() => navigate('/login')}
            style={{ color: '#2563eb', cursor: 'pointer', fontWeight: '600' }}
          >
            Sign In
          </span>
        </p>

      </div>
    </div>
  )
}

export default Register
