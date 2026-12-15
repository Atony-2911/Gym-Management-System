import { useState } from 'react';
import { Link } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Login() {
  const [email, setEmail] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Email: email, MatKhau: matKhau }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'Đăng nhập thất bại');
        setLoading(false);
        return;
      }

      localStorage.setItem('user', JSON.stringify(data.user));
      const role = (data.user.VaiTro || '').trim().toLowerCase();

      if (role === 'admin') {
        window.location.href = '/admin';
      } else if (role === 'letan') {
        window.location.href = '/letan';
      } else if (role === 'pt') {
        window.location.href = '/pt';
      } else if (role === 'hoivien') {
        window.location.href = '/hoivien';
      } else {
        window.location.href = '/';
      }
    } catch {
      setError('Không thể kết nối tới máy chủ! (Nếu dùng bản online, chờ 30 giây để server khởi động lại).');
      setLoading(false);
    }
  };

  return (
    <div style={boxStyle}>
      <h2 style={{ textAlign: 'center', marginBottom: '20px', color: '#0f172a' }}>Đăng nhập hệ thống</h2>
      {error && (
        <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 12px', borderRadius: '6px', marginBottom: '14px', fontSize: '14px', fontWeight: 'bold' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <label style={labelStyle}>Email:</label>
          <input
            type="email"
            placeholder="VD: hv.an@gym.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Mật khẩu:</label>
          <input
            type="password"
            placeholder="Nhập mật khẩu"
            value={matKhau}
            onChange={(e) => setMatKhau(e.target.value)}
            required
            style={inputStyle}
          />
        </div>

        <button type="submit" disabled={loading} style={btnStyle}>
          {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
      </form>

      <p style={{ marginTop: '18px', textAlign: 'center', fontSize: '14px', color: '#475569' }}>
        Chưa có tài khoản hội viên?{' '}
        <Link to="/register" style={{ color: '#2563eb', fontWeight: 'bold', textDecoration: 'none' }}>
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}

const boxStyle = {
  maxWidth: '420px',
  margin: '36px auto',
  padding: '28px 24px',
  backgroundColor: '#ffffff',
  border: '1px solid #cbd5e1',
  borderRadius: '10px',
  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)',
};

const labelStyle = {
  display: 'block',
  marginBottom: '6px',
  fontWeight: 'bold',
  fontSize: '14px',
  color: '#334155',
};

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '6px',
  border: '1px solid #cbd5e1',
  backgroundColor: '#fff',
  color: '#0f172a',
};

const btnStyle = {
  padding: '11px',
  borderRadius: '6px',
  border: 'none',
  backgroundColor: '#2563eb',
  color: '#fff',
  fontWeight: 'bold',
  fontSize: '15px',
  cursor: 'pointer',
};