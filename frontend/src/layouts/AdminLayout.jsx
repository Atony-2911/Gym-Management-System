import { Link, Outlet, Navigate } from 'react-router-dom';

export default function AdminLayout() {
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  // Chặn người chưa đăng nhập hoặc không phải Admin vào trang /admin
  if (!user || user.VaiTro !== 'Admin') {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = () => {
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', display: 'flex', minHeight: '100vh' }}>
      <aside style={{ width: '240px', background: '#0f172a', color: '#fff', padding: '20px' }}>
        <h2 style={{ marginTop: 0, color: '#38bdf8' }}>GYM ADMIN</h2>
        <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <li><Link to="/admin" style={{ color: '#fff', textDecoration: 'none' }}>📦 Quản lý Gói tập (CRUD)</Link></li>
          <li><Link to="/" style={{ color: '#94a3b8', textDecoration: 'none' }}>← Về giao diện User</Link></li>
        </ul>
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#f8fafc' }}>
        <header style={{ background: '#fff', padding: '15px 30px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>Bảng điều khiển Quản trị viên</strong>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ color: '#475569', fontSize: '14px' }}>{user.HoTen}</span>
            <button
              onClick={handleLogout}
              style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              Đăng xuất
            </button>
          </div>
        </header>
        <main style={{ padding: '30px' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}