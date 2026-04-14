import { Outlet, useNavigate } from 'react-router-dom'

function MainLayout() {
  const navigate = useNavigate()

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>

      {/* SIDEBAR */}
      <div style={{
        width: '220px',
        background: '#0f172a',
        color: 'white',
        padding: '20px'
      }}>
        <h2 style={{ marginBottom: '30px' }}>🚢 ShipTrack</h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button onClick={() => navigate('/')}
            style={{ padding: '10px', background: 'transparent', color: 'white', border: '1px solid #334155', borderRadius: '8px' }}>
            Dashboard
          </button>

          <button onClick={() => navigate('/upload')}
            style={{ padding: '10px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '8px' }}>
            + Upload
          </button>

          <button onClick={() => navigate('/login')}
            style={{ padding: '10px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '8px' }}>
            Logout
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div style={{ flex: 1, background: '#f1f5f9' }}>
        <Outlet />
      </div>

    </div>
  )
}

export default MainLayout
