import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Html5QrcodeScanner } from 'html5-qrcode';
import QrPaymentModal from '../components/QrPaymentModal';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Component khung Camera quét mã QR
function QrScannerBox({ onScan, onClose }) {
  const onScanRef = useRef(onScan);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    let daQuet = false;
    const container = document.getElementById('qr-reader');
    if (container) container.innerHTML = '';

    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      { fps: 10, qrbox: { width: 220, height: 220 } },
      false
    );

    scanner.render(
      (decodedText) => {
        if (daQuet) return;
        daQuet = true;
        scanner.clear().catch(() => {});
        onScanRef.current(decodedText);
      },
      () => {}
    );

    return () => {
      scanner.clear().catch(() => {});
    };
  }, []);

  return (
    <div style={{ marginTop: '16px', padding: '16px', border: '2px dashed #2563eb', borderRadius: '8px', background: '#f8fafc', maxWidth: '420px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <strong style={{ color: '#1e40af' }}>Đưa mã QR thẻ hội viên vào khung</strong>
        <button
          type="button"
          onClick={onClose}
          style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer', fontSize: '13px' }}
        >
          Đóng Camera
        </button>
      </div>
      <div id="qr-reader" style={{ width: '100%' }}></div>
    </div>
  );
}

export default function LeTanPage() {
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;
  const isAllowed = user && (user.VaiTro === 'LeTan' || user.VaiTro === 'Admin');

  const [activeTab, setActiveTab] = useState('checkin');
  const [reload, setReload] = useState(0);
  const [qrPayment, setQrPayment] = useState(null);

  // Tab 1: Check-in / Check-out Hội viên + Camera QR
  const [maTheInput, setMaTheInput] = useState('');
  const [checkInMsg, setCheckInMsg] = useState(null);
  const [history, setHistory] = useState([]);
  const [showScanner, setShowScanner] = useState(false);

  // Tab 2: Lập hóa đơn Hội viên
  const [members, setMembers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [selectedMember, setSelectedMember] = useState('');
  const [selectedPackage, setSelectedPackage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Tiền mặt');
  const [invoiceMsg, setInvoiceMsg] = useState('');

  // Tab 3: Tìm kiếm Thẻ hội viên
  const [cards, setCards] = useState([]);
  const [cardKeyword, setCardKeyword] = useState('');
  const [cardSearchQuery, setCardSearchQuery] = useState('');

  // Tab 4: Khách vãng lai (Vé ngày 1 chạm)
  const [dayTicket, setDayTicket] = useState(null);
  const [walkIns, setWalkIns] = useState([]);
  const [walkInStats, setWalkInStats] = useState({ SoLuotHomNay: 0, DoanhThuHomNay: 0, DangTap: 0 });
  const [guestPayment, setGuestPayment] = useState('Tiền mặt');
  const [walkInMsg, setWalkInMsg] = useState(null);

  useEffect(() => {
    if (!isAllowed) return;

    fetch(`${API_URL}/api/letan/hoivien`)
      .then((res) => res.json())
      .then((data) => setMembers(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err));

    fetch(`${API_URL}/api/goitap`)
      .then((res) => res.json())
      .then((data) => setPackages(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err));

    fetch(`${API_URL}/api/letan/checkin-history`)
      .then((res) => res.json())
      .then((data) => setHistory(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err));

    fetch(`${API_URL}/api/letan/vanglai`)
      .then((res) => res.json())
      .then((data) => {
        setDayTicket(data.ticket || null);
        setWalkIns(Array.isArray(data.list) ? data.list : []);
        if (data.stats) setWalkInStats(data.stats);
      })
      .catch((err) => console.error(err));
  }, [isAllowed, reload]);

  useEffect(() => {
    if (!isAllowed) return;

    const url = cardSearchQuery
      ? `${API_URL}/api/letan/the?keyword=${encodeURIComponent(cardSearchQuery)}`
      : `${API_URL}/api/letan/the`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => setCards(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err));
  }, [isAllowed, cardSearchQuery, reload]);

  if (!isAllowed) {
    return <Navigate to="/login" replace />;
  }

  const submitCheckIn = async (maTheValue) => {
    setCheckInMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/letan/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ MaThe: maTheValue }),
      });
      const data = await res.json();
      setCheckInMsg({ ok: res.ok, text: data.message || data.error });
      if (res.ok) {
        setMaTheInput('');
        setReload((r) => r + 1);
      }
    } catch {
      setCheckInMsg({ ok: false, text: 'Lỗi kết nối máy chủ!' });
    }
  };

  const handleCheckInOut = (e) => {
    e.preventDefault();
    submitCheckIn(maTheInput);
  };

  const handleQrScanned = (decodedText) => {
    const cleanCode = decodedText.trim();
    setShowScanner(false);
    setMaTheInput(cleanCode);
    submitCheckIn(cleanCode);
  };

  const handleCreateInvoice = async (e) => {
  e.preventDefault();
  setInvoiceMsg('');
  try {
    if (paymentMethod === 'Chuyển khoản') {
      const res = await fetch(`${API_URL}/api/thanhtoan/tao-qr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          MaND_Mua: Number(selectedMember),
          MaGoi: Number(selectedPackage),
          isWalkIn: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setInvoiceMsg(data.message || data.error || 'Không tạo được mã QR!');
        return;
      }
      setQrPayment({ ...data, source: 'hoadon' });
      return;
    }

    const res = await fetch(`${API_URL}/api/letan/hoadon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        MaND_Mua: Number(selectedMember),
        MaGoi: Number(selectedPackage),
        PhuongThucThanhToan: paymentMethod,
      }),
    });
    const data = await res.json();
    setInvoiceMsg(data.message || data.error);
    if (res.ok) {
      setSelectedMember('');
      setSelectedPackage('');
      setReload((r) => r + 1);
    }
  } catch {
    setInvoiceMsg('Lỗi kết nối máy chủ!');
  }
};

const handleSellDayPass = async () => {
  setWalkInMsg(null);
  try {
    if (guestPayment === 'Chuyển khoản') {
      const res = await fetch(`${API_URL}/api/thanhtoan/tao-qr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isWalkIn: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWalkInMsg({ ok: false, text: data.message || data.error || 'Không tạo được mã QR!' });
        return;
      }
      setQrPayment({ ...data, source: 'vanglai' });
      return;
    }

    const res = await fetch(`${API_URL}/api/letan/vanglai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ PhuongThucThanhToan: guestPayment }),
    });
    const data = await res.json();
    setWalkInMsg({ ok: res.ok, text: data.message || data.error });
    if (res.ok) setReload((r) => r + 1);
  } catch {
    setWalkInMsg({ ok: false, text: 'Lỗi kết nối máy chủ!' });
  }
};

  const handleWalkInCheckOut = async (maCheckIn) => {
    setWalkInMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/letan/vanglai/checkout/${maCheckIn}`, {
        method: 'PUT',
      });
      const data = await res.json();
      setWalkInMsg({ ok: res.ok, text: data.message || data.error });
      if (res.ok) setReload((r) => r + 1);
    } catch {
      setWalkInMsg({ ok: false, text: 'Lỗi kết nối máy chủ!' });
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '---';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-');
      return `${d}/${m}/${y}`;
    }
    return new Date(dateStr).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'Đang tập trong phòng';
    return new Date(dateStr).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  };

  const switchTab = (tabName) => {
    if (tabName !== 'checkin') setShowScanner(false);
    setActiveTab(tabName);
  };

  // Chỉ hiện các gói theo tháng (ThoiHanThang > 0) khi lập hóa đơn cho hội viên
  const monthlyPackages = packages.filter((p) => Number(p.ThoiHanThang) > 0);

  return (
    <div>
      <h1>Quầy Lễ tân — Quản lý tại trung tâm</h1>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '24px', borderBottom: '2px solid #e2e8f0', paddingBottom: '12px' }}>
        <button onClick={() => switchTab('checkin')} style={tabBtnStyle(activeTab === 'checkin')}>
          1. Check-in / Check-out (Quét QR)
        </button>
        <button onClick={() => switchTab('hoadon')} style={tabBtnStyle(activeTab === 'hoadon')}>
          2. Lập Hóa đơn & Gia hạn
        </button>
        <button onClick={() => switchTab('the')} style={tabBtnStyle(activeTab === 'the')}>
          3. Tìm kiếm Thẻ hội viên
        </button>
        <button onClick={() => switchTab('vanglai')} style={tabBtnStyle(activeTab === 'vanglai')}>
          4. Khách vãng lai (Vé ngày)
        </button>
      </div>

      {/* TAB 1: CHECK-IN / CHECK-OUT HỘI VIÊN */}
      {activeTab === 'checkin' && (
        <div>
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Quét mã QR / Nhập Mã thẻ hội viên</h3>
            <p style={{ color: '#475569', fontSize: '14px', marginBottom: '12px' }}>
              Có thể nhập trực tiếp Mã thẻ, dùng máy quét QR tại quầy, hoặc mở Camera để quét mã QR thẻ Online.
            </p>

            <form onSubmit={handleCheckInOut} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="number"
                placeholder="Nhập Mã thẻ (VD: 1 hoặc 2)..."
                value={maTheInput}
                onChange={(e) => setMaTheInput(e.target.value)}
                required
                style={{ ...inputStyle, maxWidth: '280px' }}
              />
              <button type="submit" style={primaryBtnStyle}>Xác nhận</button>
              <button
                type="button"
                onClick={() => setShowScanner((prev) => !prev)}
                style={{
                  padding: '10px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  background: showScanner ? '#64748b' : '#16a34a',
                  color: '#fff',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                {showScanner ? 'Tắt Camera' : 'Mở Camera quét QR'}
              </button>
            </form>

            {showScanner && (
              <QrScannerBox
                onScan={handleQrScanned}
                onClose={() => setShowScanner(false)}
              />
            )}

            {checkInMsg && (
              <div
                style={{
                  marginTop: '14px',
                  padding: '12px 16px',
                  borderRadius: '6px',
                  background: checkInMsg.ok ? '#dcfce7' : '#fee2e2',
                  color: checkInMsg.ok ? '#166534' : '#991b1b',
                  fontWeight: 'bold',
                }}
              >
                {checkInMsg.text}
              </div>
            )}
          </div>

          <h3 style={{ marginTop: '24px' }}>Lịch sử Ra / Vào gần nhất (Hội viên)</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={tableStyle}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={thTdStyle}>STT</th>
                  <th style={thTdStyle}>Mã thẻ</th>
                  <th style={thTdStyle}>Hội viên</th>
                  <th style={thTdStyle}>Thời gian vào</th>
                  <th style={thTdStyle}>Thời gian ra</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item, idx) => (
                  <tr key={item.MaCheckIn}>
                    <td style={thTdStyle}>{idx + 1}</td>
                    <td style={thTdStyle}><strong>#{item.MaThe}</strong></td>
                    <td style={thTdStyle}>{item.HoTen}</td>
                    <td style={thTdStyle}>{formatDateTime(item.ThoiGianVao)}</td>
                    <td style={{ ...thTdStyle, color: item.ThoiGianRa ? '#0f172a' : '#16a34a', fontWeight: item.ThoiGianRa ? 'normal' : 'bold' }}>
                      {formatDateTime(item.ThoiGianRa)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: LẬP HÓA ĐƠN & GIA HẠN THẺ */}
      {activeTab === 'hoadon' && (
        <div style={{ ...cardStyle, maxWidth: '560px' }}>
          <h3 style={{ marginTop: 0 }}>Lập Hóa đơn Đăng ký / Gia hạn tại quầy</h3>
          <form onSubmit={handleCreateInvoice} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Chọn Hội viên:</label>
              <select value={selectedMember} onChange={(e) => setSelectedMember(e.target.value)} required style={inputStyle}>
                <option value="">-- Chọn hội viên --</option>
                {members.map((m) => (
                  <option key={m.MaND} value={m.MaND}>
                    {m.HoTen} - {m.SoDienThoai}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Chọn Gói tập:</label>
              <select value={selectedPackage} onChange={(e) => setSelectedPackage(e.target.value)} required style={inputStyle}>
                <option value="">-- Chọn gói tập --</option>
                {monthlyPackages.map((p) => (
                  <option key={p.MaGoi} value={p.MaGoi}>
                    {p.TenGoi} ({p.ThoiHanThang} tháng) - {Number(p.GiaTien).toLocaleString('vi-VN')} VNĐ
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Phương thức thanh toán:</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} style={inputStyle}>
                <option value="Tiền mặt">Tiền mặt</option>
                <option value="Chuyển khoản">Chuyển khoản</option>
              </select>
            </div>

            <button type="submit" style={primaryBtnStyle}>Lập hóa đơn & Cập nhật thẻ</button>
          </form>

          {invoiceMsg && (
            <div style={{ marginTop: '16px', padding: '12px', background: '#dbeafe', color: '#1e40af', borderRadius: '6px', fontWeight: 'bold' }}>
              {invoiceMsg}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TÌM KIẾM THẺ HỘI VIÊN */}
      {activeTab === 'the' && (
        <div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setCardSearchQuery(cardKeyword.trim());
            }}
            style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px', maxWidth: '520px' }}
          >
            <input
              type="text"
              placeholder="Tìm theo Mã thẻ, Họ tên hoặc SĐT..."
              value={cardKeyword}
              onChange={(e) => setCardKeyword(e.target.value)}
              style={{ ...inputStyle, flex: 1, minWidth: '220px' }}
            />
            <button type="submit" style={primaryBtnStyle}>Tìm kiếm</button>
            {(cardKeyword || cardSearchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setCardKeyword('');
                  setCardSearchQuery('');
                }}
                style={{ padding: '10px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
              >
                Xóa lọc
              </button>
            )}
          </form>

          {cards.length === 0 ? (
            <div style={{ padding: '16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#b91c1c' }}>
              Không tìm thấy thẻ hội viên nào khớp với từ khóa &quot;{cardSearchQuery}&quot;.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={tableStyle}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={thTdStyle}>Mã thẻ</th>
                    <th style={thTdStyle}>Họ tên hội viên</th>
                    <th style={thTdStyle}>Số điện thoại</th>
                    <th style={thTdStyle}>Ngày kích hoạt</th>
                    <th style={thTdStyle}>Ngày hết hạn</th>
                    <th style={thTdStyle}>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {cards.map((c) => (
                    <tr key={c.MaThe}>
                      <td style={thTdStyle}><strong>#{c.MaThe}</strong></td>
                      <td style={thTdStyle}>{c.HoTen}</td>
                      <td style={thTdStyle}>{c.SoDienThoai}</td>
                      <td style={thTdStyle}>{formatDate(c.NgayKichHoat)}</td>
                      <td style={thTdStyle}>{formatDate(c.NgayHetHan)}</td>
                      <td style={thTdStyle}>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '13px',
                            fontWeight: 'bold',
                            background: c.TrangThaiThucTe === 'Còn hạn' ? '#dcfce7' : '#fee2e2',
                            color: c.TrangThaiThucTe === 'Còn hạn' ? '#166534' : '#991b1b',
                          }}
                        >
                          {c.TrangThaiThucTe}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: KHÁCH VÃNG LAI (BÁN VÉ NGÀY 1 CHẠM) */}
      {activeTab === 'vanglai' && (
        <div>
          {/* 3 thẻ thống kê nhanh */}
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <div style={{ ...cardStyle, flex: '1 1 180px', borderLeft: '4px solid #2563eb' }}>
              <div style={{ fontSize: '13px', color: '#64748b' }}>Vé ngày đã bán hôm nay</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a', marginTop: '4px' }}>
                {walkInStats.SoLuotHomNay} lượt
              </div>
            </div>
            <div style={{ ...cardStyle, flex: '1 1 180px', borderLeft: '4px solid #f59e0b' }}>
              <div style={{ fontSize: '13px', color: '#64748b' }}>Khách lẻ đang tập</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#d97706', marginTop: '4px' }}>
                {walkInStats.DangTap} người
              </div>
            </div>
            <div style={{ ...cardStyle, flex: '1 1 180px', borderLeft: '4px solid #16a34a' }}>
              <div style={{ fontSize: '13px', color: '#64748b' }}>Doanh thu vé ngày hôm nay</div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#16a34a', marginTop: '4px' }}>
                {Number(walkInStats.DoanhThuHomNay || 0).toLocaleString('vi-VN')} VNĐ
              </div>
            </div>
          </div>

          {/* Khung bán vé ngày 1 chạm */}
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Bán vé ngày tại quầy (Khách vãng lai)</h3>
            <p style={{ color: '#475569', fontSize: '14px', marginBottom: '14px' }}>
              Khách tập lẻ không cần tạo tài khoản. Bấm nút bên dưới để tự động lập hóa đơn vé ngày và ghi nhận giờ vào phòng tập.
            </p>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ padding: '10px 14px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px' }}>
                Giá vé hiện tại:{' '}
                <strong style={{ color: '#dc2626', fontSize: '16px' }}>
                  {dayTicket ? `${Number(dayTicket.GiaTien).toLocaleString('vi-VN')} VNĐ` : 'Chưa cấu hình'}
                </strong>
              </div>

              <select
                value={guestPayment}
                onChange={(e) => setGuestPayment(e.target.value)}
                style={{ ...inputStyle, width: 'auto', minWidth: '150px' }}
              >
                <option value="Tiền mặt">Tiền mặt</option>
                <option value="Chuyển khoản">Chuyển khoản</option>
              </select>

              <button
                type="button"
                onClick={handleSellDayPass}
                style={{ ...primaryBtnStyle, background: '#16a34a' }}
              >
                + Bán vé ngày &amp; Check-in ngay
              </button>
            </div>

            {walkInMsg && (
              <div
                style={{
                  marginTop: '14px',
                  padding: '12px 16px',
                  borderRadius: '6px',
                  background: walkInMsg.ok ? '#dcfce7' : '#fee2e2',
                  color: walkInMsg.ok ? '#166534' : '#991b1b',
                  fontWeight: 'bold',
                }}
              >
                {walkInMsg.text}
              </div>
            )}
          </div>

          <h3 style={{ marginTop: '24px' }}>Danh sách lượt Khách vãng lai gần nhất</h3>
          {walkIns.length === 0 ? (
            <p style={{ color: '#64748b' }}>Chưa có lượt khách vãng lai nào.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={tableStyle}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={thTdStyle}>STT</th>
                    <th style={thTdStyle}>Đối tượng</th>
                    <th style={thTdStyle}>Thời gian vào</th>
                    <th style={thTdStyle}>Thời gian ra</th>
                    <th style={thTdStyle}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {walkIns.map((g, idx) => (
                    <tr key={g.MaCheckIn}>
                      <td style={thTdStyle}>{idx + 1}</td>
                      <td style={thTdStyle}><strong>Khách vãng lai (Vé ngày)</strong></td>
                      <td style={thTdStyle}>{formatDateTime(g.ThoiGianVao)}</td>
                      <td style={{ ...thTdStyle, color: g.ThoiGianRa ? '#0f172a' : '#16a34a', fontWeight: g.ThoiGianRa ? 'normal' : 'bold' }}>
                        {formatDateTime(g.ThoiGianRa)}
                      </td>
                      <td style={thTdStyle}>
                        {!g.ThoiGianRa ? (
                          <button
                            onClick={() => handleWalkInCheckOut(g.MaCheckIn)}
                            style={{ background: '#f59e0b', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
                          >
                            Check-out
                          </button>
                        ) : (
                          'Đã về'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {/* Khung hiển thị mã VietQR chuyển khoản tự động */}
   <QrPaymentModal
     paymentData={qrPayment}
     onClose={() => setQrPayment(null)}
     onSuccess={(info) => {
       setReload((r) => r + 1);
       if (info.source === 'hoadon') {
         setSelectedMember('');
         setSelectedPackage('');
         setInvoiceMsg(`Đã nhận chuyển khoản ${Number(info.soTien).toLocaleString('vi-VN')} VNĐ (${info.maGiaoDich}) và tự động gia hạn thẻ thành công!`);
       } else {
         setWalkInMsg({
           ok: true,
           text: `Đã nhận chuyển khoản vé ngày ${Number(info.soTien).toLocaleString('vi-VN')} VNĐ (${info.maGiaoDich}) và Check-in thành công!`,
         });
       }
     }}
   />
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
  width: '100%',
  padding: '10px 12px',
  borderRadius: '6px',
  border: '1px solid #cbd5e1',
  fontSize: '14px',
  boxSizing: 'border-box',
  background: '#fff',
  color: '#0f172a',
};

const primaryBtnStyle = {
  padding: '10px 18px',
  borderRadius: '6px',
  border: 'none',
  background: '#2563eb',
  color: '#fff',
  fontWeight: 'bold',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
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