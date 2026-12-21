import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function HoiVienPage() {
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;
  const isAllowed = user && user.VaiTro === 'HoiVien';
  const maND = user ? user.MaND : null;

  const [card, setCard] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [ptSummary, setPtSummary] = useState({
    tongDuocTap: 0,
    tongDaTap: 0,
    tongDangCho: 0,
    tongConLai: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('invoices');

  useEffect(() => {
    if (!isAllowed || !maND) return;

    fetch(`${API_URL}/api/hoivien/tongquan/${maND}`)
      .then((res) => res.json())
      .then((data) => {
        setCard(data.card || null);
        setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
        setCheckins(Array.isArray(data.checkins) ? data.checkins : []);
        if (data.ptSummary) setPtSummary(data.ptSummary);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [isAllowed, maND]);

  if (!isAllowed) {
    return <Navigate to="/login" replace />;
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '---';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-');
      return `${d}/${m}/${y}`;
    }
    return new Date(dateStr).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  };

  const formatDateTimeVN = (dateStr) => {
    if (!dateStr) return 'Đang tập trong phòng';
    return new Date(dateStr).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  };

  return (
    <div>
      <h1>Trang cá nhân Hội viên</h1>

      {loading ? (
        <p style={{ color: '#475569' }}>Đang tải dữ liệu hội viên...</p>
      ) : (
        <>
          {/* KHỐI 1: THẺ HỘI VIÊN ONLINE CÓ MÃ QR */}
          <div style={cardBoxStyle}>
            {card ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '24px' }}>
                {/* Thông tin bên trái */}
                <div style={{ flex: 1, minWidth: '260px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, color: '#0f172a' }}>Thẻ Hội Viên Online</h2>
                    <span
                      style={{
                        padding: '4px 12px',
                        borderRadius: '14px',
                        fontSize: '13px',
                        fontWeight: 'bold',
                        background: card.TrangThaiThucTe === 'Còn hạn' ? '#dcfce7' : '#fee2e2',
                        color: card.TrangThaiThucTe === 'Còn hạn' ? '#166534' : '#991b1b',
                      }}
                    >
                      {card.TrangThaiThucTe}
                    </span>
                  </div>

                  <p style={infoRowStyle}><strong>Chủ thẻ:</strong> {user.HoTen}</p>
                  <p style={infoRowStyle}><strong>Số điện thoại:</strong> {user.SoDienThoai}</p>
                  <p style={infoRowStyle}><strong>Mã thẻ:</strong> <span style={{ color: '#2563eb', fontWeight: 'bold' }}>#{card.MaThe}</span></p>
                  <p style={infoRowStyle}><strong>Ngày kích hoạt:</strong> {formatDate(card.NgayKichHoat)}</p>
                  <p style={infoRowStyle}>
                    <strong>Ngày hết hạn:</strong> {formatDate(card.NgayHetHan)}
                    {card.SoNgayConLai >= 0 ? (
                      <span style={{ color: '#16a34a', marginLeft: '8px', fontWeight: 'bold' }}>
                        (Còn {card.SoNgayConLai} ngày)
                      </span>
                    ) : (
                      <span style={{ color: '#dc2626', marginLeft: '8px', fontWeight: 'bold' }}>
                        (Đã hết hạn — Vui lòng gia hạn)
                      </span>
                    )}
                  </p>

                  {/* Tổng hợp quyền lợi buổi tập PT */}
                  <div
                    style={{
                      marginTop: '10px',
                      padding: '10px 14px',
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '14px',
                      color: '#334155',
                    }}
                  >
                    <strong>Quyền lợi tập với PT:</strong>{' '}
                    Được tập <strong>{ptSummary.tongDuocTap}</strong> | Đã tập{' '}
                    <strong>{ptSummary.tongDaTap}</strong>
                    {ptSummary.tongDangCho > 0 && (
                      <>
                        {' '}| Đang chờ <strong>{ptSummary.tongDangCho}</strong>
                      </>
                    )}{' '}
                    | Còn lại{' '}
                    <strong style={{ color: ptSummary.tongConLai > 0 ? '#16a34a' : '#dc2626' }}>
                      {ptSummary.tongConLai} buổi
                    </strong>
                  </div>

                  <div style={{ marginTop: '14px' }}>
                    <Link
                      to="/"
                      style={{ display: 'inline-block', padding: '9px 16px', background: '#16a34a', color: '#fff', textDecoration: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px' }}
                    >
                      + Gia hạn gói tập Online (Quét QR)
                    </Link>
                  </div>
                </div>

                {/* Mã QR bên phải */}
                <div style={qrWrapperStyle}>
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${card.MaThe}`}
                    alt={`Mã QR thẻ ${card.MaThe}`}
                    style={{ width: '160px', height: '160px', display: 'block', margin: '0 auto' }}
                  />
                  <p style={{ margin: '10px 0 4px', fontWeight: 'bold', color: '#0f172a' }}>
                    Mã QR: #{card.MaThe}
                  </p>
                  <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                    Đưa mã này cho Lễ tân quét khi quên thẻ cứng
                  </p>
                </div>
              </div>
            ) : (
              <div style={{ padding: '12px', background: '#fef9c3', border: '1px solid #fde047', borderRadius: '6px', color: '#854d0e' }}>
                <strong>Bạn chưa có thẻ hội viên!</strong> Vui lòng mua gói tập tại Quầy Lễ tân hoặc{' '}
                <Link to="/" style={{ color: '#1d4ed8', fontWeight: 'bold' }}>
                  Mua gói Online bằng QR ngay →
                </Link>
              </div>
            )}
          </div>

          {/* KHỐI 2: TAB LỊCH SỬ HÓA ĐƠN & LỊCH SỬ CHECK-IN */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '28px', marginBottom: '16px', borderBottom: '2px solid #e2e8f0', paddingBottom: '12px' }}>
            <button onClick={() => setActiveTab('invoices')} style={tabBtnStyle(activeTab === 'invoices')}>
              Lịch sử Hóa đơn ({invoices.length})
            </button>
            <button onClick={() => setActiveTab('checkins')} style={tabBtnStyle(activeTab === 'checkins')}>
              Lịch sử Check-in / Check-out ({checkins.length})
            </button>
          </div>

          {/* TAB HÓA ĐƠN */}
          {activeTab === 'invoices' && (
            invoices.length === 0 ? (
              <p style={{ color: '#64748b' }}>Bạn chưa có hóa đơn đăng ký gói tập nào.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={tableStyle}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      <th style={thTdStyle}>STT</th>
                      <th style={thTdStyle}>Tên gói tập</th>
                      <th style={thTdStyle}>Thời hạn</th>
                      <th style={thTdStyle}>Ngày mua</th>
                      <th style={thTdStyle}>Thanh toán</th>
                      <th style={thTdStyle}>Tổng tiền</th>
                      <th style={thTdStyle}>Buổi tập PT (Được / Đã / Còn)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((hd, idx) => (
                      <tr key={hd.MaHoaDon}>
                        <td style={thTdStyle}>{idx + 1}</td>
                        <td style={thTdStyle}><strong>{hd.TenGoi}</strong></td>
                        <td style={thTdStyle}>{hd.ThoiHanThang} tháng</td>
                        <td style={thTdStyle}>{formatDate(hd.NgayMua)}</td>
                        <td style={thTdStyle}>{hd.PhuongThucThanhToan}</td>
                        <td style={{ ...thTdStyle, color: '#dc2626', fontWeight: 'bold' }}>
                          {Number(hd.TongTien).toLocaleString('vi-VN')} VNĐ
                        </td>
                        <td style={thTdStyle}>
                          {Number(hd.SoBuoiPT || 0) === 0 ? (
                            <span style={{ color: '#64748b', fontSize: '13px' }}>
                              Được: 0 | Đã tập: 0 | Còn lại: 0
                            </span>
                          ) : (
                            <div style={{ fontSize: '13px', lineHeight: 1.5 }}>
                              <div>Được tập: <strong>{hd.SoBuoiPT}</strong> buổi</div>
                              <div>
                                Đã tập: <strong>{hd.DaTapPT}</strong> buổi
                                {hd.DangChoPT > 0 && (
                                  <span style={{ color: '#d97706' }}> (Đang chờ: {hd.DangChoPT})</span>
                                )}
                              </div>
                              <div>
                                Còn lại:{' '}
                                <strong style={{ color: hd.ConLaiPT > 0 ? '#16a34a' : '#dc2626' }}>
                                  {hd.ConLaiPT} buổi
                                </strong>
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* TAB LỊCH SỬ CHECK-IN / CHECK-OUT */}
          {activeTab === 'checkins' && (
            checkins.length === 0 ? (
              <p style={{ color: '#64748b' }}>Chưa có lượt Check-in nào được ghi nhận.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={tableStyle}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      <th style={thTdStyle}>STT</th>
                      <th style={thTdStyle}>Mã thẻ</th>
                      <th style={thTdStyle}>Thời gian vào</th>
                      <th style={thTdStyle}>Thời gian ra</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checkins.map((c, idx) => (
                      <tr key={c.MaCheckIn}>
                        <td style={thTdStyle}>{idx + 1}</td>
                        <td style={thTdStyle}><strong>#{c.MaThe}</strong></td>
                        <td style={thTdStyle}>{formatDateTimeVN(c.ThoiGianVao)}</td>
                        <td style={{ ...thTdStyle, color: c.ThoiGianRa ? '#0f172a' : '#16a34a', fontWeight: c.ThoiGianRa ? 'normal' : 'bold' }}>
                          {formatDateTimeVN(c.ThoiGianRa)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}

const cardBoxStyle = {
  background: '#fff',
  border: '1px solid #cbd5e1',
  borderRadius: '10px',
  padding: '24px',
  boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
};

const infoRowStyle = {
  margin: '8px 0',
  color: '#334155',
  fontSize: '15px',
};

const qrWrapperStyle = {
  textAlign: 'center',
  padding: '16px',
  border: '1px dashed #94a3b8',
  borderRadius: '8px',
  background: '#f8fafc',
  width: '210px',
};

const tabBtnStyle = (active) => ({
  padding: '10px 16px',
  borderRadius: '6px',
  border: 'none',
  cursor: 'pointer',
  fontWeight: 'bold',
  background: active ? '#2563eb' : '#e2e8f0',
  color: active ? '#fff' : '#334155',
});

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