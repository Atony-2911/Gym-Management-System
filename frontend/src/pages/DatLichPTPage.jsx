import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function DatLichPTPage() {
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;
  const isAllowed = user && user.VaiTro === 'HoiVien';
  const maND = user ? user.MaND : null;

  const [activeTab, setActiveTab] = useState('search');
  const [reload, setReload] = useState(0);
  const [msg, setMsg] = useState(null);

  const [availableSlots, setAvailableSlots] = useState([]);
  const [ptKeyword, setPtKeyword] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState({ keyword: '', ngayTap: '' });

  const [myBookings, setMyBookings] = useState([]);

  useEffect(() => {
    if (!isAllowed) return;

    const params = new URLSearchParams();
    if (searchFilter.keyword) params.append('keyword', searchFilter.keyword);
    if (searchFilter.ngayTap) params.append('ngayTap', searchFilter.ngayTap);

    const url = params.toString()
      ? `${API_URL}/api/datlich/trong?${params.toString()}`
      : `${API_URL}/api/datlich/trong`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => setAvailableSlots(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err));
  }, [isAllowed, searchFilter, reload]);

  useEffect(() => {
    if (!isAllowed || !maND) return;

    fetch(`${API_URL}/api/datlich/hoivien/${maND}`)
      .then((res) => res.json())
      .then((data) => setMyBookings(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err));
  }, [isAllowed, maND, reload]);

  if (!isAllowed) {
    return <Navigate to="/login" replace />;
  }

  const handleSearch = (e) => {
    e.preventDefault();
    setSearchFilter({ keyword: ptKeyword.trim(), ngayTap: dateFilter });
  };

  const handleResetFilter = () => {
    setPtKeyword('');
    setDateFilter('');
    setSearchFilter({ keyword: '', ngayTap: '' });
  };

  const handleBook = async (maCaTap) => {
    setMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/datlich`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ MaCaTap: maCaTap, MaND_HoiVien: maND }),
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

  const handleCancel = async (maDatLich) => {
    if (!window.confirm('Bạn có chắc muốn hủy lịch tập này không?')) return;
    setMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/datlich/huy/${maDatLich}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ MaND_HoiVien: maND }),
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

  const formatDateVN = (isoDate) => {
    if (!isoDate) return '---';
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}/${y}`;
  };

  const formatDateTimeVN = (dateStr) => {
    if (!dateStr) return '---';
    return new Date(dateStr).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  };

  const renderBookingStatus = (b) => {
    if (b.TrangThaiBooking === 'Hoàn thành') {
      return { text: 'Hoàn thành', style: { background: '#dcfce7', color: '#166534' } };
    }
    if (b.TrangThaiBooking === 'Đã hủy') {
      return { text: 'Đã hủy', style: { background: '#fee2e2', color: '#991b1b' } };
    }
    if (b.SoPhutConLai <= 0) {
      return { text: 'Đã qua giờ', style: { background: '#e2e8f0', color: '#475569' } };
    }
    return { text: 'Chờ tập', style: { background: '#fef3c7', color: '#92400e' } };
  };

  const renderBookingAction = (b) => {
    if (b.TrangThaiBooking !== 'Chờ tập') return '---';
    if (b.SoPhutConLai <= 0) {
      return <span style={{ color: '#64748b', fontSize: '13px' }}>Đã qua giờ tập</span>;
    }
    if (b.SoPhutConLai < 120) {
      return <span style={{ color: '#b45309', fontSize: '13px' }}>Quá hạn hủy (&lt; 2h)</span>;
    }
    return (
      <button
        onClick={() => handleCancel(b.MaDatLich)}
        style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
      >
        Hủy lịch
      </button>
    );
  };

  return (
    <div>
      <h1>Đặt lịch Huấn luyện viên (PT)</h1>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px', borderBottom: '2px solid #e2e8f0', paddingBottom: '12px' }}>
        <button onClick={() => setActiveTab('search')} style={tabBtnStyle(activeTab === 'search')}>
          1. Tìm & Đặt lịch PT trống ({availableSlots.length})
        </button>
        <button onClick={() => setActiveTab('mybookings')} style={tabBtnStyle(activeTab === 'mybookings')}>
          2. Lịch tập PT của tôi ({myBookings.length})
        </button>
      </div>

      {msg && (
        <div
          style={{
            marginBottom: '16px',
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

      {activeTab === 'search' && (
        <div>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <input
              type="text"
              placeholder="Tìm theo tên PT (VD: Bảo, Lan)..."
              value={ptKeyword}
              onChange={(e) => setPtKeyword(e.target.value)}
              style={{ ...inputStyle, minWidth: '240px' }}
            />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              style={inputStyle}
            />
            <button type="submit" style={primaryBtnStyle}>Tìm lịch trống</button>
            {(ptKeyword || dateFilter || searchFilter.keyword || searchFilter.ngayTap) && (
              <button
                type="button"
                onClick={handleResetFilter}
                style={{ padding: '10px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
              >
                Xóa lọc
              </button>
            )}
          </form>

          {availableSlots.length === 0 ? (
            <div style={{ padding: '16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#b91c1c' }}>
              {searchFilter.keyword || searchFilter.ngayTap
                ? 'Không tìm thấy ca PT trống nào khớp với điều kiện tìm kiếm.'
                : 'Hiện chưa có ca tập PT nào còn trống.'}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '18px' }}>
              {availableSlots.map((slot) => (
                <div key={slot.MaCaTap} style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <strong style={{ fontSize: '16px', color: '#0f172a' }}>PT: {slot.TenPT}</strong>
                    <span style={{ background: '#dbeafe', color: '#1e40af', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>
                      Trống
                    </span>
                  </div>
                  <p style={{ margin: '6px 0', color: '#475569' }}>SĐT: {slot.SdtPT}</p>
                  <p style={{ margin: '6px 0' }}><strong>Ngày:</strong> {formatDateVN(slot.NgayTap)}</p>
                  <p style={{ margin: '6px 0' }}><strong>Giờ:</strong> {slot.GioBatDau} - {slot.GioKetThuc} (60 phút)</p>
                  <button
                    onClick={() => handleBook(slot.MaCaTap)}
                    style={{ ...primaryBtnStyle, width: '100%', marginTop: '12px' }}
                  >
                    Đặt lịch ca này
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'mybookings' && (
        <div>
          <p style={{ color: '#475569', fontSize: '14px', marginTop: 0 }}>
            Lưu ý: Hội viên chỉ được hủy lịch trước giờ tập tối thiểu <strong>2 tiếng</strong>.
          </p>

          {myBookings.length === 0 ? (
            <p style={{ color: '#64748b' }}>Bạn chưa đặt lịch tập PT nào.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={tableStyle}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={thTdStyle}>STT</th>
                    <th style={thTdStyle}>Huấn luyện viên</th>
                    <th style={thTdStyle}>Ngày tập</th>
                    <th style={thTdStyle}>Khung giờ</th>
                    <th style={thTdStyle}>Thời điểm đặt</th>
                    <th style={thTdStyle}>Trạng thái</th>
                    <th style={thTdStyle}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {myBookings.map((b, idx) => {
                    const statusInfo = renderBookingStatus(b);
                    return (
                      <tr key={b.MaDatLich}>
                        <td style={thTdStyle}>{idx + 1}</td>
                        <td style={thTdStyle}><strong>{b.TenPT}</strong><br /><small style={{ color: '#64748b' }}>{b.SdtPT}</small></td>
                        <td style={thTdStyle}>{formatDateVN(b.NgayTap)}</td>
                        <td style={thTdStyle}>{b.GioBatDau} - {b.GioKetThuc}</td>
                        <td style={thTdStyle}>{formatDateTimeVN(b.NgayDat)}</td>
                        <td style={thTdStyle}>
                          <span style={{ ...statusInfo.style, padding: '4px 10px', borderRadius: '12px', fontSize: '13px', fontWeight: 'bold' }}>
                            {statusInfo.text}
                          </span>
                        </td>
                        <td style={thTdStyle}>{renderBookingAction(b)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const tabBtnStyle = (active) => ({
  padding: '10px 16px',
  borderRadius: '6px',
  border: 'none',
  cursor: 'pointer',
  fontWeight: 'bold',
  background: active ? '#2563eb' : '#e2e8f0',
  color: active ? '#fff' : '#334155',
});

const inputStyle = {
  padding: '10px 12px',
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