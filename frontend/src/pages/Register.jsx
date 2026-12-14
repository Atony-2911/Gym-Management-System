import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Register() {
  const [form, setForm] = useState({ HoTen: '', SoDienThoai: '', Email: '', MatKhau: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'Đăng ký thất bại');
        return;
      }

      alert(data.message);
      navigate('/login');
    } catch (err) {
        console.error(err);
        setError('Không thể kết nối tới máy chủ!');
    }
  };

  return (
    <div style={boxStyle}>
      <h2 style={{ textAlign: 'center', marginBottom: '20px' }}>Đăng ký Hội viên</h2>
      {error && <p style={{ color: '#ff6b6b', marginBottom: '12px' }}>{error}</p>}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <input
          type="text"
          placeholder="Họ và tên"
          value={form.HoTen}
          onChange={(e) => setForm({ ...form, HoTen: e.target.value })}
          required
          style={inputStyle}
        />
        <input
          type="text"
          placeholder="Số điện thoại"
          value={form.SoDienThoai}
          onChange={(e) => setForm({ ...form, SoDienThoai: e.target.value })}
          required
          style={inputStyle}
        />
        <input
          type="email"
          placeholder="Email"
          value={form.Email}
          onChange={(e) => setForm({ ...form, Email: e.target.value })}
          required
          style={inputStyle}
        />
        <input
          type="password"
          placeholder="Mật khẩu"
          value={form.MatKhau}
          onChange={(e) => setForm({ ...form, MatKhau: e.target.value })}
          required
          style={inputStyle}
        />
        <button type="submit" style={btnStyle}>Tạo tài khoản</button>
      </form>

      <p style={{ marginTop: '16px', textAlign: 'center', fontSize: '14px' }}>
        Đã có tài khoản? <Link to="/login" style={{ color: '#60a5fa' }}>Đăng nhập</Link>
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
  backgroundColor: '#16a34a',
  color: '#fff',
  fontWeight: 'bold',
  cursor: 'pointer',
};