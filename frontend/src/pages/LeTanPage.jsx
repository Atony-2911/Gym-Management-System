import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Html5QrcodeScanner } from 'html5-qrcode';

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
        if (daQuet) return; // Chặn quét lặp liên tiếp gây Check-in rồi Check-out ngay lập tức
        daQuet = true;
        scanner.clear().catch(() => {});
        onScanRef.current(decodedText);
      },
      () => {
        // Bỏ qua khung hình chưa có mã QR
      }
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

  // State cho Check-in / Check-out + Camera QR
  const [maTheInput, setMaTheInput] = useState('');
  const [checkInMsg, setCheckInMsg] = useState(null);
  const [history, setHistory] = useState([]);
  const [showScanner, setShowScanner] = useState(false);

  // State cho Lập hóa đơn
  const [members, setMembers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [selectedMember, setSelectedMember] = useState('');
  const [selectedPackage, setSelectedPackage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Tiền mặt');
  const [invoiceMsg, setInvoiceMsg] = useState('');

  // State cho Tìm kiếm Thẻ hội viên
  const [cards, setCards] = useState([]);
  const [cardKeyword, setCardKeyword] = useState('');
  const [cardSearchQuery, setCardSearchQuery] = useState('');

  // Tải dữ liệu hội viên, gói tập và lịch sử check-in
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
  }, [isAllowed, reload]);

  // Tải & tìm kiếm danh sách Thẻ hội viên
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

  // Chặn người không phải Lễ tân hoặc Admin
  if (!isAllowed) {
    return <Navigate to="/login" replace />;
  }

  // Hàm gọi API Check-in / Check-out (dùng chung cho cả nhập tay và quét Camera QR)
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

  // Xử lý khi nhập tay và bấm Xác nhận
  const handleCheckInOut = (e) => {
    e.preventDefault();
    submitCheckIn(maTheInput);
  };

  // Xử lý khi Camera đọc được mã QR
  const handleQrScanned = (decodedText) => {
    const cleanCode = decodedText.trim();
    setShowScanner(false); // Tự tắt camera ngay sau khi quét xong 1 lượt
    setMaTheInput(cleanCode);
    submitCheckIn(cleanCode);
  };

  // Xử lý Lập hóa đơn & Gia hạn
  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    setInvoiceMsg('');
    try {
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

  const formatDate = (dateStr) => {
    if (!dateStr) return '---';
    return new Date(dateStr).toLocaleDateString('vi-VN');
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'Đang tập trong phòng';
    return new Date(dateStr).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  };

  return (
    <div>
      <h1>Quầy Lễ tân — Quản lý tại trung tâm</h1>

      {/* Thanh chuyển 3 tab chức năng */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', borderBottom: '2px solid #e2e8f0', paddingBottom: '12px' }}>
        <button onClick={() => setActiveTab('checkin')} style={tabBtnStyle(activeTab === 'checkin')}>
          1. Check-in / Check-out (Quét mã thẻ)
        </button>
        <button
          onClick={() => {
            setShowScanner(false);
            setActiveTab('hoadon');
          }}
          style={tabBtnStyle(activeTab === 'hoadon')}
        >
          2. Lập Hóa đơn & Gia hạn thẻ
        </button>
        <button
          onClick={() => {
            setShowScanner(false);
            setActiveTab('the');
          }}
          style={tabBtnStyle(activeTab === 'the')}
        >
          3. Tìm kiếm Thẻ hội viên
        </button>
      </div>

      {/* TAB 1: CHECK-IN / CHECK-OUT */}
      {activeTab === 'checkin' && (
        <div>
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>Quét mã QR / Nhập Mã thẻ hội viên</h3>
            <p style={{ color: '#475569', fontSize: '14px' }}>
              Có thể nhập trực tiếp Mã thẻ, dùng máy quét QR tại quầy, hoặc bấm nút mở Camera bên dưới để quét mã QR thẻ Online.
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

            {/* Khung Camera quét QR */}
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

          <h3 style={{ marginTop: '24px' }}>Lịch sử Ra / Vào gần nhất</h3>
          <table style={tableStyle}>
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                <th style={thTdStyle}>Mã lượt</th>
                <th style={thTdStyle}>Mã thẻ</th>
                <th style={thTdStyle}>Hội viên</th>
                <th style={thTdStyle}>Thời gian vào</th>
                <th style={thTdStyle}>Thời gian ra</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.MaCheckIn}>
                  <td style={thTdStyle}>#{item.MaCheckIn}</td>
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
                {packages.map((p) => (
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
            style={{ display: 'flex', gap: '10px', marginBottom: '20px', maxWidth: '520px' }}
          >
            <input
              type="text"
              placeholder="Tìm theo Mã thẻ, Họ tên hoặc SĐT..."
              value={cardKeyword}
              onChange={(e) => setCardKeyword(e.target.value)}
              style={inputStyle}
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
};

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '6px',
  border: '1px solid #cbd5e1',
  fontSize: '14px',
  boxSizing: 'border-box',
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