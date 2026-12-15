import { Link, Outlet } from 'react-router-dom';

export default function UserLayout() {
  // Đọc thông tin người dùng đã lưu lúc đăng nhập
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  const handleLogout = () => {
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: '#1e293b', color: '#fff', padding: '15px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ margin: 0 }}>GYM FITNESS CENTER</h2>

        <nav style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <Link to="/" style={{ color: '#fff', textDecoration: 'none', fontWeight: 'bold' }}>
            Trang chủ (Gói tập)
          </Link>

          {/* Chỉ hiện link Admin nếu đang đăng nhập đúng vai trò Admin */}
          {user && user.VaiTro === 'Admin' && (
            <Link to="/admin" style={{ color: '#38bdf8', textDecoration: 'none', fontWeight: 'bold' }}>
              Vào trang Admin →
            </Link>
          )}
          
          {/* Hiện link Quầy Lễ tân cho Lễ tân (và Admin để tiện quản lý) */}
          {user && (user.VaiTro === 'LeTan' || user.VaiTro === 'Admin') && (
            <Link to="/letan" style={{ color: '#4ade80', textDecoration: 'none', fontWeight: 'bold' }}>
              Quầy Lễ tân
            </Link>
          )}
          
          {/* Hiện link Thẻ & Lịch sử cho Hội viên */}
          {user && user.VaiTro === 'HoiVien' && (
            <Link to="/hoivien" style={{ color: '#facc15', textDecoration: 'none', fontWeight: 'bold' }}>
              Thẻ & Lịch sử
            </Link>
          )}

          {/* Hiện link Đặt lịch PT cho Hội viên */}
          {user && user.VaiTro === 'HoiVien' && (
            <Link to="/datlich-pt" style={{ color: '#c084fc', textDecoration: 'none', fontWeight: 'bold' }}>
              Đặt lịch PT
            </Link>
          )}

          {/* Hiện link Lịch dạy PT cho PT */}
          {user && user.VaiTro === 'PT' && (
            <Link to="/pt" style={{ color: '#fb923c', textDecoration: 'none', fontWeight: 'bold' }}>
              Lịch dạy PT
            </Link>
          )}
          
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ color: '#cbd5e1', fontSize: '14px' }}>
                Xin chào, <strong style={{ color: '#fff' }}>{user.HoTen}</strong> ({user.VaiTro})
              </span>
              <button
                onClick={handleLogout}
                style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Đăng xuất
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <Link to="/login" style={{ color: '#38bdf8', textDecoration: 'none', fontWeight: 'bold' }}>
                Đăng nhập
              </Link>
              <Link to="/register" style={{ background: '#2563eb', color: '#fff', textDecoration: 'none', padding: '6px 12px', borderRadius: '6px', fontWeight: 'bold' }}>
                Đăng ký
              </Link>
            </div>
          )}
        </nav>
      </header>

      <main style={{ flex: 1, padding: '30px', maxWidth: '1100px', width: '100%', margin: '0 auto' }}>
        <Outlet />
      </main>

      <footer style={{ background: '#f1f5f9', textAlign: 'center', padding: '15px', color: '#475569' }}>
        © 2026 Hệ thống Quản lý & Đặt lịch Trung tâm GYM
      </footer>
    </div>
  );
}