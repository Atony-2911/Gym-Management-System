import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function UserHome() {
  const [packages, setPackages] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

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

  return (
    <div>
      <h1>Danh sách Gói tập GYM</h1>

      {/* Thanh tìm kiếm gói tập */}
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', marginTop: '15px', marginBottom: '20px', maxWidth: '520px' }}>
        <input
          type="text"
          placeholder="Nhập tên gói tập (VD: Basic, Standard, VIP)..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          style={{ flex: 1, padding: '10px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px' }}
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

      {/* Nếu không có kết quả thì hiện thông báo, không hiện danh sách cũ */}
      {packages.length === 0 ? (
        <div style={{ marginTop: '20px', padding: '16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#b91c1c' }}>
          {searchQuery
            ? `Không có gói tập nào khớp với từ khóa "${searchQuery}".`
            : 'Hiện chưa có gói tập nào trong hệ thống.'}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px', marginTop: '20px' }}>
          {packages.map((pkg) => (
            <div key={pkg.MaGoi} style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '20px', background: '#fff' }}>
              <h3 style={{ marginTop: 0, color: '#0f172a' }}>{pkg.TenGoi}</h3>
              <p style={{ color: '#475569' }}>{pkg.MoTa}</p>
              <p>
                <strong>Thời hạn:</strong>{' '}
                {Number(pkg.ThoiHanThang) === 0 ? '1 buổi (Vé ngày tại quầy)' : `${pkg.ThoiHanThang} tháng`}
              </p>
              <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#dc2626' }}>
                {Number(pkg.GiaTien).toLocaleString('vi-VN')} VNĐ
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}