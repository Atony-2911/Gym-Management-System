import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Register() {
  const [form, setForm] = useState({ HoTen: '', SoDienThoai: '', Email: '', MatKhau: '' });
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        setMsg({ ok: false, text: data.message || 'Đăng ký thất bại!' });
        setLoading(false);
        return;
      }

      setMsg({ ok: true, text: data.message });
      setTimeout(() => navigate('/login'), 1200);
    } catch {
      setMsg({ ok: false, text: 'Không thể kết nối tới máy chủ!' });
      setLoading(false);
    }
  };

  return (
    <div style={boxStyle}>
      <h2 style={{ textAlign: 'center', marginBottom: '20px', color: '#0f172a' }}>Đăng ký Hội viên</h2>
      {msg && (
        <div
          style={{
            background: msg.ok ? '#dcfce7' : '#fee2e2',
            color: msg.ok ? '#166534' : '#991b1b',
            padding: '10px 12px',
            borderRadius: '6px',
            marginBottom: '14px',
            fontSize: '14px',
            fontWeight: 'bold',
          }}
        >
          {msg.text}
        </div>
      )}

      <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <label style={labelStyle}>Họ và tên:</label>
          <input
            type="text"
            placeholder="VD: Nguyễn Văn A"
            value={form.HoTen}
            onChange={(e) => setForm({ ...form, HoTen: e.target.value })}
            required
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Số điện thoại:</label>
          <input
            type="text"
            placeholder="VD: 0909123456"
            value={form.SoDienThoai}
            onChange={(e) => setForm({ ...form, SoDienThoai: e.target.value })}
            required
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Email:</label>
          <input
            type="email"
            placeholder="VD: email@gmail.com"
            value={form.Email}
            onChange={(e) => setForm({ ...form, Email: e.target.value })}
            required
            style={inputStyle}
          />
        </div>

        <div>
          <label style={labelStyle}>Mật khẩu:</label>
          <input
            type="password"
            placeholder="Nhập mật khẩu"
            value={form.MatKhau}
            onChange={(e) => setForm({ ...form, MatKhau: e.target.value })}
            required
            style={inputStyle}
          />
        </div>

        <button type="submit" disabled={loading} style={btnStyle}>
          {loading ? 'Đang xử lý...' : 'Tạo tài khoản'}
        </button>
      </form>

      <p style={{ marginTop: '18px', textAlign: 'center', fontSize: '14px', color: '#475569' }}>
        Đã có tài khoản?{' '}
        <Link to="/login" style={{ color: '#2563eb', fontWeight: 'bold', textDecoration: 'none' }}>
          Đăng nhập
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