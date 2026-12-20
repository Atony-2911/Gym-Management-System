import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QrPaymentModal from '../components/QrPaymentModal';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function UserHome() {
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  const [packages, setPackages] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [qrPayment, setQrPayment] = useState(null);
  const [msg, setMsg] = useState(null);
  const [loadingPkgId, setLoadingPkgId] = useState(null);

  useEffect(() => {
    const url = searchQuery
      ? `${API_URL}/api/goitap?keyword=${encodeURIComponent(searchQuery)}`
      : `${API_URL}/api/goitap`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => setPackages(Array.isArray(data) ? data : []))
      .catch((err) => console.error('Lỗi tải gói tập:', err));
  }, [searchQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearchQuery(keyword.trim());
  };

  const handleReset = () => {
    setKeyword('');
    setSearchQuery('');
  };

  const handleBuyOnline = async (pkg) => {
    if (!user) return;
    setMsg(null);
    setLoadingPkgId(pkg.MaGoi);
    try {
      const res = await fetch(`${API_URL}/api/thanhtoan/tao-qr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          MaND_Mua: user.MaND,
          MaGoi: pkg.MaGoi,
          isWalkIn: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ ok: false, text: data.message || data.error || 'Không tạo được mã QR!' });
      } else {
        setQrPayment(data);
      }
    } catch {
      setMsg({ ok: false, text: 'Lỗi kết nối máy chủ!' });
    } finally {
      setLoadingPkgId(null);
    }
  };

  return (
    <div>
      <h1>Danh sách Gói tập GYM</h1>

      {/* Thanh tìm kiếm gói tập */}
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '15px', marginBottom: '20px', maxWidth: '520px' }}>
        <input
          type="text"
          placeholder="Nhập tên gói tập (VD: Basic, Standard, VIP)..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          style={{ flex: 1, minWidth: '220px', padding: '10px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px' }}
        />
        <button
          type="submit"
          style={{ padding: '10px 18px', borderRadius: '6px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}
        >
          Tìm kiếm
        </button>
        {(keyword || searchQuery) && (
          <button
            type="button"
            onClick={handleReset}
            style={{ padding: '10px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', color: '#334155', cursor: 'pointer' }}
          >
            Xóa lọc
          </button>
        )}
      </form>

      {msg && (
        <div
          style={{
            marginBottom: '18px',
            padding: '12px 16px',
            borderRadius: '8px',
            background: msg.ok ? '#dcfce7' : '#fee2e2',
            color: msg.ok ? '#166534' : '#991b1b',
            fontWeight: 'bold',
          }}
        >
          {msg.text}{' '}
          {msg.ok && (
            <Link to="/hoivien" style={{ color: '#15803d', textDecoration: 'underline', marginLeft: '6px' }}>
              Xem Thẻ Hội Viên ngay →
            </Link>
          )}
        </div>
      )}

      {packages.length === 0 ? (
        <div style={{ marginTop: '20px', padding: '16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#b91c1c' }}>
          {searchQuery
            ? `Không có gói tập nào khớp với từ khóa "${searchQuery}".`
            : 'Hiện chưa có gói tập nào trong hệ thống.'}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px', marginTop: '20px' }}>
          {packages.map((pkg) => {
            const isDayPass = Number(pkg.ThoiHanThang) === 0;
            return (
              <div
                key={pkg.MaGoi}
                style={{
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  padding: '20px',
                  background: '#fff',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <h3 style={{ marginTop: 0, color: '#0f172a' }}>{pkg.TenGoi}</h3>
                  <p style={{ color: '#475569', marginBottom: '10px' }}>{pkg.MoTa}</p>
                  <p style={{ marginBottom: '8px' }}>
                    <strong>Thời hạn:</strong>{' '}
                    {isDayPass ? '1 buổi (Vé ngày tại quầy)' : `${pkg.ThoiHanThang} tháng`}
                  </p>
                  <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#dc2626', marginBottom: '14px' }}>
                    {Number(pkg.GiaTien).toLocaleString('vi-VN')} VNĐ
                  </p>
                </div>

                {/* Nút mua / gia hạn QR Online cho Hội viên */}
                {!isDayPass && (
                  user && user.VaiTro === 'HoiVien' ? (
                    <button
                      type="button"
                      disabled={loadingPkgId === pkg.MaGoi}
                      onClick={() => handleBuyOnline(pkg)}
                      style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '6px',
                        border: 'none',
                        background: '#16a34a',
                        color: '#fff',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                      }}
                    >
                      {loadingPkgId === pkg.MaGoi ? 'Đang tạo mã QR...' : 'Đăng ký / Gia hạn (Quét QR)'}
                    </button>
                  ) : !user ? (
                    <Link
                      to="/login"
                      style={{
                        display: 'block',
                        textAlign: 'center',
                        padding: '9px',
                        borderRadius: '6px',
                        border: '1px solid #2563eb',
                        color: '#2563eb',
                        textDecoration: 'none',
                        fontWeight: 'bold',
                        fontSize: '14px',
                      }}
                    >
                      Đăng nhập để mua Online
                    </Link>
                  ) : null
                )}
              </div>
            );
          })}
        </div>
      )}

      <QrPaymentModal
        paymentData={qrPayment}
        onClose={() => setQrPayment(null)}
        onSuccess={(info) => {
          setMsg({
            ok: true,
            text: `Thanh toán thành công gói "${info.tenGoi}" (${info.maGiaoDich})! Thẻ hội viên của bạn đã được kích hoạt/gia hạn.`,
          });
        }}
      />
    </div>
  );
}