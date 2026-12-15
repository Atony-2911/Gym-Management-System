import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function PTPage() {
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;
  const isAllowed = user && user.VaiTro === 'PT';
  const maPT = user ? user.MaND : null;

  const [slots, setSlots] = useState([]);
  const [ngayTap, setNgayTap] = useState('');
  const [gioBatDau, setGioBatDau] = useState('08:00');
  const [msg, setMsg] = useState(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!isAllowed || !maPT) return;

    fetch(`${API_URL}/api/pt/calam/${maPT}`)
      .then((res) => res.json())
      .then((data) => setSlots(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err));
  }, [isAllowed, maPT, reload]);

  if (!isAllowed) {
    return <Navigate to="/login" replace />;
  }

  const handleCreateSlot = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/pt/calam`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          MaND_PT: maPT,
          NgayTap: ngayTap,
          GioBatDau: gioBatDau,
        }),
      });
      const data = await res.json();
      setMsg({ ok: res.ok, text: data.message || data.error });
      if (res.ok) {
        setReload((r) => r + 1);
      }
    } catch {
      setMsg({ ok: false, text: 'Lỗi kết nối máy chủ!' });
    }
  };

  const handleDeleteSlot = async (maCaTap) => {
    if (!window.confirm('Xác nhận xóa ca trống này?')) return;
    setMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/pt/calam/${maCaTap}`, { method: 'DELETE' });
      const data = await res.json();
      setMsg({ ok: res.ok, text: data.message || data.error });
      if (res.ok) setReload((r) => r + 1);
    } catch {
      setMsg({ ok: false, text: 'Lỗi kết nối máy chủ!' });
    }
  };

  const handleComplete = async (maDatLich) => {
    setMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/pt/hoanthanh/${maDatLich}`, { method: 'PUT' });
      const data = await res.json();
      setMsg({ ok: res.ok, text: data.message || data.error });
      if (res.ok) setReload((r) => r + 1);
    } catch {
      setMsg({ ok: false, text: 'Lỗi kết nối máy chủ!' });
    }
  };

  const formatDateVN = (isoDate) => {
    if (!isoDate) return '---';
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}/${y}`;
  };

  const renderSlotStatus = (s) => {
    const daQuaGio = s.SoPhutConLai <= 0;

    if (s.TrangThai === 'Trống') {
      if (daQuaGio) {
        return (
          <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '13px', fontWeight: 'bold', background: '#e2e8f0', color: '#475569' }}>
            Đã qua giờ (Không có khách)
          </span>
        );
      }
      return (
        <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '13px', fontWeight: 'bold', background: '#dbeafe', color: '#1e40af' }}>
          Trống
        </span>
      );
    }

    if (s.TrangThaiBooking === 'Hoàn thành') {
      return (
        <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '13px', fontWeight: 'bold', background: '#dcfce7', color: '#166534' }}>
          Đã hoàn thành
        </span>
      );
    }

    if (daQuaGio) {
      return (
        <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '13px', fontWeight: 'bold', background: '#ffedd5', color: '#9a3412' }}>
          Đã qua giờ (Chờ xác nhận)
        </span>
      );
    }

    return (
      <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '13px', fontWeight: 'bold', background: '#fef3c7', color: '#92400e' }}>
        Đã đặt (Chờ tập)
      </span>
    );
  };

  return (
    <div>
      <h1>Quản lý Lịch dạy — PT {user.HoTen}</h1>

      <div style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>Tạo ca rảnh mới (cố định 60 phút)</h3>
        <form onSubmit={handleCreateSlot} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div>
            <label style={labelStyle}>Ngày tập:</label>
            <input
              type="date"
              value={ngayTap}
              onChange={(e) => setNgayTap(e.target.value)}
              required
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Giờ bắt đầu (06:00 - 21:00):</label>
            <input
              type="time"
              value={gioBatDau}
              onChange={(e) => setGioBatDau(e.target.value)}
              min="06:00"
              max="21:00"
              required
              style={inputStyle}
            />
          </div>

          <button type="submit" style={primaryBtnStyle}>+ Mở ca 60 phút</button>
        </form>

        {msg && (
          <div
            style={{
              marginTop: '14px',
              padding: '12px 16px',
              borderRadius: '6px',
              background: msg.ok ? '#dcfce7' : '#fee2e2',
              color: msg.ok ? '#166534' : '#991b1b',
              fontWeight: 'bold',
            }}
          >
            {msg.text}
          </div>
        )}
      </div>

      <h3 style={{ marginTop: '28px' }}>Danh sách ca dạy của bạn ({slots.length})</h3>
      {slots.length === 0 ? (
        <p style={{ color: '#64748b' }}>Bạn chưa tạo ca tập nào. Hãy mở ca mới ở khung trên.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                <th style={thTdStyle}>STT</th>
                <th style={thTdStyle}>Ngày tập</th>
                <th style={thTdStyle}>Khung giờ</th>
                <th style={thTdStyle}>Trạng thái</th>
                <th style={thTdStyle}>Hội viên đặt</th>
                <th style={thTdStyle}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {slots.map((s, idx) => (
                <tr key={s.MaCaTap}>
                  <td style={thTdStyle}>{idx + 1}</td>
                  <td style={thTdStyle}><strong>{formatDateVN(s.NgayTap)}</strong></td>
                  <td style={thTdStyle}>{s.GioBatDau} - {s.GioKetThuc}</td>
                  <td style={thTdStyle}>{renderSlotStatus(s)}</td>
                  <td style={thTdStyle}>
                    {s.HoTenHoiVien ? `${s.HoTenHoiVien} (${s.SdtHoiVien})` : '---'}
                  </td>
                  <td style={thTdStyle}>
                    {s.TrangThai === 'Trống' && (
                      <button
                        onClick={() => handleDeleteSlot(s.MaCaTap)}
                        style={{
                          background: s.SoPhutConLai <= 0 ? '#64748b' : '#ef4444',
                          color: '#fff',
                          border: 'none',
                          padding: '6px 12px',
                          borderRadius: '5px',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                        }}
                      >
                        {s.SoPhutConLai <= 0 ? 'Xóa ca cũ' : 'Xóa ca'}
                      </button>
                    )}
                    {s.TrangThaiBooking === 'Chờ tập' && (
                      <button
                        onClick={() => handleComplete(s.MaDatLich)}
                        style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        Hoàn thành
                      </button>
                    )}
                    {s.TrangThaiBooking === 'Hoàn thành' && '---'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const cardStyle = {
  background: '#fff',
  border: '1px solid #cbd5e1',
  borderRadius: '8px',
  padding: '20px',
};

const labelStyle = {
  display: 'block',
  marginBottom: '6px',
  fontWeight: 'bold',
  color: '#334155',
  fontSize: '14px',
};

const inputStyle = {
  padding: '9px 12px',
  borderRadius: '6px',
  border: '1px solid #cbd5e1',
  fontSize: '14px',
};

const primaryBtnStyle = {
  padding: '10px 18px',
  borderRadius: '6px',
  border: 'none',
  background: '#2563eb',
  color: '#fff',
  fontWeight: 'bold',
  cursor: 'pointer',
};

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  background: '#fff',
  border: '1px solid #cbd5e1',
};

const thTdStyle = {
  border: '1px solid #e2e8f0',
  padding: '10px 12px',
  textAlign: 'left',
};