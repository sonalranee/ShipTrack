import { Link } from 'react-router-dom'

function Navbar() {
  return (
    <nav style={{
      background: '#0a1628',
      padding: '0 30px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: '60px',
      borderBottom: '1px solid #1e2d45'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '40px' }}>
        <div style={{
          width: '36px', height: '36px', background: '#1a3a5c',
          borderRadius: '50%', display: 'flex', alignItems: 'center',
          justifyContent: 'center', color: '#4da6ff', fontWeight: 'bold', fontSize: '16px'
        }}>S</div>
        {['Dashboard', 'Shipments', 'Tracking'].map((item, i) => (
          <Link key={item} to={i === 0 ? '/' : '/upload'} style={{
            color: i === 0 ? 'white' : '#8899aa',
            textDecoration: 'none',
            fontSize: '14px',
            fontWeight: i === 0 ? '600' : '400',
            background: i === 0 ? '#1a3a5c' : 'transparent',
            padding: '6px 14px',
            borderRadius: '6px'
          }}>{item}</Link>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{
          width: '34px', height: '34px', borderRadius: '50%',
          background: '#2a4a6c', display: 'flex', alignItems: 'center',
          justifyContent: 'center', color: 'white', fontSize: '13px'
        }}>U</div>
        <div>
          <div style={{ color: 'white', fontSize: '13px', fontWeight: '600' }}>User</div>
          <div style={{ color: '#8899aa', fontSize: '11px' }}>Logistics manager</div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar