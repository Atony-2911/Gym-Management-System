import { useState } from 'react';
import { Link } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Login() {
  const [email, setEmail] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Email: email, MatKhau: matKhau }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'Đăng nhập thất bại');
        return;
      }

      // Lưu thông tin user vào localStorage để giữ trạng thái đăng nhập
      localStorage.setItem('user', JSON.stringify(data.user));
      alert(`Chào mừng ${data.user.HoTen} (${data.user.VaiTro})!`);

      // Chuyển trang theo vai trò
      if (data.user.VaiTro === 'Admin') {
        window.location.href = '/admin';
      } else if (data.user.VaiTro === 'LeTan') {
        window.location.href = '/letan';
      } else if (data.user.VaiTro === 'PT') {
        window.location.href = '/pt';
      } else if (data.user.VaiTro === 'HoiVien') {
        window.location.href = '/hoivien';
      } else {
        window.location.href = '/';
      }
    } catch {
      setError('Không thể kết nối tới máy chủ!');
    }
  };

  return (
    <div style={boxStyle}>
      <h2 style={{ textAlign: 'center', marginBottom: '20px' }}>Đăng nhập</h2>
      {error && <p style={{ color: '#ff6b6b', marginBottom: '12px' }}>{error}</p>}

      <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <input
          type="email"
          placeholder="Email (VD: admin@gym.com)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={inputStyle}
        />
        <input
          type="password"
          placeholder="Mật khẩu (VD: 123456)"
          value={matKhau}
          onChange={(e) => setMatKhau(e.target.value)}
          required
          style={inputStyle}
        />
        <button type="submit" style={btnStyle}>Đăng nhập</button>
      </form>

      <p style={{ marginTop: '16px', textAlign: 'center', fontSize: '14px' }}>
        Chưa có tài khoản? <Link to="/register" style={{ color: '#60a5fa' }}>Đăng ký ngay</Link>
      </p>
    </div>
  );
}

const boxStyle = {
  maxWidth: '400px',
  margin: '60px auto',
  padding: '28px',
  backgroundColor: '#141414',
  border: '1px solid #333',
  borderRadius: '10px',
  color: '#fff',
};

const inputStyle = {
  padding: '10px 12px',
  borderRadius: '6px',
  border: '1px solid #444',
  backgroundColor: '#222',
  color: '#fff',
};

const btnStyle = {
  padding: '10px',
  borderRadius: '6px',
  border: 'none',
  backgroundColor: '#2563eb',
  color: '#fff',
  fontWeight: 'bold',
  cursor: 'pointer',
};