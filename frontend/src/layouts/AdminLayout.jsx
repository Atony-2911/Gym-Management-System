import { Link, Outlet, Navigate } from 'react-router-dom';

export default function AdminLayout() {
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  if (!user || user.VaiTro !== 'Admin') {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = () => {
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <h2 style={{ margin: 0, color: '#38bdf8', fontSize: '20px' }}>GYM ADMIN</h2>
        <ul className="admin-sidebar-links">
          <li>
            <Link to="/admin" style={{ color: '#fff', textDecoration: 'none', fontWeight: 'bold' }}>
              Quản trị Hệ thống
            </Link>
          </li>
          <li>
            <Link to="/letan" style={{ color: '#4ade80', textDecoration: 'none', fontWeight: 'bold' }}>
              Mở Quầy Lễ tân
            </Link>
          </li>
          <li>
            <Link to="/" style={{ color: '#94a3b8', textDecoration: 'none' }}>
              ← Về giao diện User
            </Link>
          </li>
        </ul>
      </aside>

      <div className="admin-content">
        <header className="admin-topbar">
          <strong>Bảng điều khiển Quản trị viên</strong>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ color: '#475569', fontSize: '14px' }}>{user.HoTen}</span>
            <button
              onClick={handleLogout}
              style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontWeight: 'bold' }}
            >
              Đăng xuất
            </button>
          </div>
        </header>
        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}