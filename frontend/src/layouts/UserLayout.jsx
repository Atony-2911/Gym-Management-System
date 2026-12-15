import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';

export default function UserLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  const handleLogout = () => {
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="user-header">
        <div className="user-header-top">
          <Link to="/" onClick={closeMenu} className="brand-title">
            GYM FITNESS CENTER
          </Link>

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? '✕ Đóng' : '☰ Menu'}
          </button>
        </div>

        <nav className={`user-nav ${menuOpen ? 'open' : ''}`}>
          <Link to="/" onClick={closeMenu} style={{ color: '#fff', textDecoration: 'none', fontWeight: 'bold' }}>
            Gói tập
          </Link>

          {user && user.VaiTro === 'Admin' && (
            <Link to="/admin" onClick={closeMenu} style={{ color: '#38bdf8', textDecoration: 'none', fontWeight: 'bold' }}>
              Trang Admin →
            </Link>
          )}

          {user && (user.VaiTro === 'LeTan' || user.VaiTro === 'Admin') && (
            <Link to="/letan" onClick={closeMenu} style={{ color: '#4ade80', textDecoration: 'none', fontWeight: 'bold' }}>
              Quầy Lễ tân
            </Link>
          )}

          {user && user.VaiTro === 'HoiVien' && (
            <Link to="/hoivien" onClick={closeMenu} style={{ color: '#facc15', textDecoration: 'none', fontWeight: 'bold' }}>
              Thẻ QR &amp; Lịch sử
            </Link>
          )}

          {user && user.VaiTro === 'HoiVien' && (
            <Link to="/datlich-pt" onClick={closeMenu} style={{ color: '#c084fc', textDecoration: 'none', fontWeight: 'bold' }}>
              Đặt lịch PT
            </Link>
          )}

          {user && user.VaiTro === 'PT' && (
            <Link to="/pt" onClick={closeMenu} style={{ color: '#fb923c', textDecoration: 'none', fontWeight: 'bold' }}>
              Lịch dạy PT
            </Link>
          )}

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ color: '#cbd5e1', fontSize: '14px' }}>
                <strong style={{ color: '#fff' }}>{user.HoTen}</strong> ({user.VaiTro})
              </span>
              <button
                onClick={handleLogout}
                style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontWeight: 'bold' }}
              >
                Đăng xuất
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <Link to="/login" onClick={closeMenu} style={{ color: '#38bdf8', textDecoration: 'none', fontWeight: 'bold' }}>
                Đăng nhập
              </Link>
              <Link
                to="/register"
                onClick={closeMenu}
                style={{ background: '#2563eb', color: '#fff', textDecoration: 'none', padding: '6px 14px', borderRadius: '6px', fontWeight: 'bold' }}
              >
                Đăng ký
              </Link>
            </div>
          )}
        </nav>
      </header>

      <main className="user-main">
        <Outlet />
      </main>

      <footer style={{ background: '#f1f5f9', textAlign: 'center', padding: '14px', color: '#475569', fontSize: '14px', borderTop: '1px solid #e2e8f0' }}>
        © 2026 Hệ thống Quản lý &amp; Đặt lịch Trung tâm GYM
      </footer>
    </div>
  );
}