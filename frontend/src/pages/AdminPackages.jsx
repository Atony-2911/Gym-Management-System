import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function AdminPackages() {
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;
  const isAllowed = user && user.VaiTro === 'Admin';

  const [activeTab, setActiveTab] = useState('dashboard');
  const [reload, setReload] = useState(0);

  // Tab 1: Thống kê tổng quan
  const [stats, setStats] = useState(null);

  // Tab 2: CRUD Gói tập
  const [packages, setPackages] = useState([]);
  const [pkgForm, setPkgForm] = useState({ TenGoi: '', MoTa: '', GiaTien: '', ThoiHanThang: '' });
  const [editingId, setEditingId] = useState(null);
  const [pkgMsg, setPkgMsg] = useState(null);

  // Tab 3: Quản lý Tài khoản
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [userForm, setUserForm] = useState({
    HoTen: '',
    SoDienThoai: '',
    Email: '',
    MatKhau: '',
    VaiTro: 'LeTan',
  });
  const [userMsg, setUserMsg] = useState(null);

  // Tải thống kê và danh sách gói tập
  useEffect(() => {
    if (!isAllowed) return;

    fetch(`${API_URL}/api/admin/thongke`)
      .then((res) => res.json())
      .then((data) => setStats(data))
      .catch((err) => console.error(err));

    fetch(`${API_URL}/api/goitap`)
      .then((res) => res.json())
      .then((data) => setPackages(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err));
  }, [isAllowed, reload]);

  // Tải danh sách tài khoản theo bộ lọc vai trò
  useEffect(() => {
    if (!isAllowed) return;

    const url = roleFilter === 'ALL'
      ? `${API_URL}/api/admin/users`
      : `${API_URL}/api/admin/users?vaiTro=${roleFilter}`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => setUsers(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err));
  }, [isAllowed, roleFilter, reload]);

  if (!isAllowed) {
    return <Navigate to="/login" replace />;
  }

  // ===== XỬ LÝ GÓI TẬP =====
  const handleSavePackage = async (e) => {
    e.preventDefault();
    setPkgMsg(null);
    const url = editingId ? `${API_URL}/api/goitap/${editingId}` : `${API_URL}/api/goitap`;
    const method = editingId ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          TenGoi: pkgForm.TenGoi,
          MoTa: pkgForm.MoTa,
          GiaTien: Number(pkgForm.GiaTien),
          ThoiHanThang: Number(pkgForm.ThoiHanThang),
        }),
      });
      const data = await res.json();
      setPkgMsg({ ok: res.ok, text: data.message || data.error });
      if (res.ok) {
        setPkgForm({ TenGoi: '', MoTa: '', GiaTien: '', ThoiHanThang: '' });
        setEditingId(null);
        setReload((r) => r + 1);
      }
    } catch {
      setPkgMsg({ ok: false, text: 'Lỗi kết nối máy chủ!' });
    }
  };

  const handleEditPackage = (pkg) => {
    setEditingId(pkg.MaGoi);
    setPkgForm({
      TenGoi: pkg.TenGoi,
      MoTa: pkg.MoTa || '',
      GiaTien: pkg.GiaTien,
      ThoiHanThang: pkg.ThoiHanThang,
    });
    setPkgMsg(null);
  };

  const handleDeletePackage = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa gói tập này không?')) return;
    setPkgMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/goitap/${id}`, { method: 'DELETE' });
      const data = await res.json();
      setPkgMsg({ ok: res.ok, text: data.message || data.error });
      if (res.ok) setReload((r) => r + 1);
    } catch {
      setPkgMsg({ ok: false, text: 'Lỗi kết nối máy chủ!' });
    }
  };

  // ===== XỬ LÝ TÀI KHOẢN NHÂN VIÊN =====
  const handleCreateUser = async (e) => {
    e.preventDefault();
    setUserMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/admin/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userForm),
      });
      const data = await res.json();
      setUserMsg({ ok: res.ok, text: data.message || data.error });
      if (res.ok) {
        setUserForm({ HoTen: '', SoDienThoai: '', Email: '', MatKhau: '', VaiTro: 'LeTan' });
        setReload((r) => r + 1);
      }
    } catch {
      setUserMsg({ ok: false, text: 'Lỗi kết nối máy chủ!' });
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (targetUser.MaND === user.MaND) {
      setUserMsg({ ok: false, text: 'Không thể tự xóa tài khoản Admin đang đăng nhập!' });
      return;
    }
    if (!window.confirm(`Xác nhận xóa tài khoản "${targetUser.HoTen}"?`)) return;
    setUserMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/admin/users/${targetUser.MaND}`, { method: 'DELETE' });
      const data = await res.json();
      setUserMsg({ ok: res.ok, text: data.message || data.error });
      if (res.ok) setReload((r) => r + 1);
    } catch {
      setUserMsg({ ok: false, text: 'Lỗi kết nối máy chủ!' });
    }
  };

  const formatDateTimeVN = (dateStr) => {
    if (!dateStr) return '---';
    return new Date(dateStr).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  };

  const roleBadge = (vaiTro) => {
    const map = {
      Admin: { bg: '#fee2e2', color: '#991b1b', label: 'Quản trị (Admin)' },
      LeTan: { bg: '#dcfce7', color: '#166534', label: 'Lễ tân' },
      PT: { bg: '#ffedd5', color: '#9a3412', label: 'HLV (PT)' },
      HoiVien: { bg: '#dbeafe', color: '#1e40af', label: 'Hội viên' },
    };
    const item = map[vaiTro] || { bg: '#e2e8f0', color: '#334155', label: vaiTro };
    return (
      <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', background: item.bg, color: item.color }}>
        {item.label}
      </span>
    );
  };

  return (
    <div>
      <h1>Trang Quản trị Hệ thống (Admin)</h1>

      {/* Thanh chuyển 3 tab */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '24px', borderBottom: '2px solid #e2e8f0', paddingBottom: '12px' }}>
        <button onClick={() => setActiveTab('dashboard')} style={tabBtnStyle(activeTab === 'dashboard')}>
          1. Thống kê tổng quan
        </button>
        <button onClick={() => setActiveTab('packages')} style={tabBtnStyle(activeTab === 'packages')}>
          2. Quản lý Gói tập ({packages.length})
        </button>
        <button onClick={() => setActiveTab('users')} style={tabBtnStyle(activeTab === 'users')}>
          3. Quản lý Tài khoản &amp; Nhân viên
        </button>
      </div>

      {/* TAB 1: THỐNG KÊ TỔNG QUAN */}
      {activeTab === 'dashboard' && (
        <div>
          {!stats ? (
            <p style={{ color: '#64748b' }}>Đang tải dữ liệu thống kê...</p>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px', marginBottom: '28px' }}>
                <div style={{ ...cardStyle, borderLeft: '4px solid #16a34a' }}>
                  <div style={{ fontSize: '13px', color: '#64748b' }}>Tổng doanh thu hệ thống</div>
                  <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#16a34a', marginTop: '6px' }}>
                    {Number(stats.revenue?.TongDoanhThu || 0).toLocaleString('vi-VN')} VNĐ
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                    Tổng {stats.revenue?.TongHoaDon || 0} hóa đơn (gồm gói tháng &amp; vé ngày)
                  </div>
                </div>

                <div style={{ ...cardStyle, borderLeft: '4px solid #2563eb' }}>
                  <div style={{ fontSize: '13px', color: '#64748b' }}>Doanh thu hôm nay</div>
                  <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#2563eb', marginTop: '6px' }}>
                    {Number(stats.revenue?.DoanhThuHomNay || 0).toLocaleString('vi-VN')} VNĐ
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                    Tính theo ngày Việt Nam (UTC+7)
                  </div>
                </div>

                <div style={{ ...cardStyle, borderLeft: '4px solid #9333ea' }}>
                  <div style={{ fontSize: '13px', color: '#64748b' }}>Hội viên còn hạn / Tổng</div>
                  <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#7e22ce', marginTop: '6px' }}>
                    {stats.members?.HoiVienConHan || 0} / {stats.members?.TongHoiVien || 0}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                    Nhân sự (Lễ tân &amp; PT): {stats.members?.TongNhanVien || 0} người
                  </div>
                </div>

                <div style={{ ...cardStyle, borderLeft: '4px solid #f59e0b' }}>
                  <div style={{ fontSize: '13px', color: '#64748b' }}>Lượt Check-in hôm nay</div>
                  <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#d97706', marginTop: '6px' }}>
                    {stats.checkins?.LuotCheckInHomNay || 0} lượt
                  </div>
                  <div style={{ fontSize: '12px', color: '#16a34a', marginTop: '4px', fontWeight: 'bold' }}>
                    Đang tập trong phòng: {stats.checkins?.DangTapHienTai || 0} người
                  </div>
                </div>
              </div>

              <h3>10 Hóa đơn thu tiền gần nhất</h3>
              {(!stats.recentInvoices || stats.recentInvoices.length === 0) ? (
                <p style={{ color: '#64748b' }}>Chưa có hóa đơn nào trong hệ thống.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={tableStyle}>
                    <thead>
                      <tr style={{ background: '#f1f5f9' }}>
                        <th style={thTdStyle}>STT</th>
                        <th style={thTdStyle}>Khách hàng</th>
                        <th style={thTdStyle}>Gói tập / Vé ngày</th>
                        <th style={thTdStyle}>Thời gian mua</th>
                        <th style={thTdStyle}>Thanh toán</th>
                        <th style={thTdStyle}>Số tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentInvoices.map((hd, idx) => (
                        <tr key={hd.MaHoaDon}>
                          <td style={thTdStyle}>{idx + 1}</td>
                          <td style={thTdStyle}><strong>{hd.HoTen}</strong></td>
                          <td style={thTdStyle}>{hd.TenGoi}</td>
                          <td style={thTdStyle}>{formatDateTimeVN(hd.NgayMua)}</td>
                          <td style={thTdStyle}>{hd.PhuongThucThanhToan}</td>
                          <td style={{ ...thTdStyle, color: '#dc2626', fontWeight: 'bold' }}>
                            {Number(hd.TongTien).toLocaleString('vi-VN')} VNĐ
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: QUẢN LÝ GÓI TẬP (CRUD) */}
      {activeTab === 'packages' && (
        <div>
          <div style={{ ...cardStyle, marginBottom: '24px' }}>
            <h3 style={{ marginTop: 0 }}>{editingId ? 'Chỉnh sửa Gói tập' : 'Thêm Gói tập mới'}</h3>
            <form onSubmit={handleSavePackage} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              <div>
                <label style={labelStyle}>Tên gói tập:</label>
                <input
                  type="text"
                  placeholder="VD: Gói VIP 6 Tháng"
                  value={pkgForm.TenGoi}
                  onChange={(e) => setPkgForm({ ...pkgForm, TenGoi: e.target.value })}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Giá tiền (VNĐ):</label>
                <input
                  type="number"
                  min="0"
                  placeholder="VD: 500000"
                  value={pkgForm.GiaTien}
                  onChange={(e) => setPkgForm({ ...pkgForm, GiaTien: e.target.value })}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Thời hạn (tháng, nhập 0 cho vé ngày):</label>
                <input
                  type="number"
                  min="0"
                  placeholder="VD: 1, 3, 12 hoặc 0"
                  value={pkgForm.ThoiHanThang}
                  onChange={(e) => setPkgForm({ ...pkgForm, ThoiHanThang: e.target.value })}
                  required
                  style={inputStyle}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Mô tả quyền lợi:</label>
                <input
                  type="text"
                  placeholder="VD: Tập tự do full thiết bị, miễn phí tủ đồ..."
                  value={pkgForm.MoTa}
                  onChange={(e) => setPkgForm({ ...pkgForm, MoTa: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px' }}>
                <button type="submit" style={primaryBtnStyle}>
                  {editingId ? 'Lưu thay đổi' : '+ Thêm gói tập'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setPkgForm({ TenGoi: '', MoTa: '', GiaTien: '', ThoiHanThang: '' });
                    }}
                    style={{ padding: '10px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                  >
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>

            {pkgMsg && (
              <div style={alertStyle(pkgMsg.ok)}>{pkgMsg.text}</div>
            )}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={tableStyle}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={thTdStyle}>STT</th>
                  <th style={thTdStyle}>Tên gói</th>
                  <th style={thTdStyle}>Mô tả</th>
                  <th style={thTdStyle}>Thời hạn</th>
                  <th style={thTdStyle}>Giá tiền</th>
                  <th style={thTdStyle}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {packages.map((pkg, idx) => (
                  <tr key={pkg.MaGoi}>
                    <td style={thTdStyle}>{idx + 1}</td>
                    <td style={thTdStyle}><strong>{pkg.TenGoi}</strong></td>
                    <td style={thTdStyle}>{pkg.MoTa || '---'}</td>
                    <td style={thTdStyle}>
                      {Number(pkg.ThoiHanThang) === 0 ? '1 buổi (Vé ngày)' : `${pkg.ThoiHanThang} tháng`}
                    </td>
                    <td style={{ ...thTdStyle, fontWeight: 'bold', color: '#dc2626' }}>
                      {Number(pkg.GiaTien).toLocaleString('vi-VN')} VNĐ
                    </td>
                    <td style={thTdStyle}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => handleEditPackage(pkg)}
                          style={{ background: '#f59e0b', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          Sửa
                        </button>
                        <button
                          onClick={() => handleDeletePackage(pkg.MaGoi)}
                          style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: QUẢN LÝ TÀI KHOẢN & TẠO NHÂN VIÊN */}
      {activeTab === 'users' && (
        <div>
          <div style={{ ...cardStyle, marginBottom: '24px' }}>
            <h3 style={{ marginTop: 0 }}>Cấp tài khoản Nhân viên mới (Lễ tân / Huấn luyện viên PT)</h3>
            <form onSubmit={handleCreateUser} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
              <div>
                <label style={labelStyle}>Họ và tên:</label>
                <input
                  type="text"
                  placeholder="VD: Nguyễn Minh Tuấn"
                  value={userForm.HoTen}
                  onChange={(e) => setUserForm({ ...userForm, HoTen: e.target.value })}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Số điện thoại:</label>
                <input
                  type="text"
                  placeholder="VD: 0912345678"
                  value={userForm.SoDienThoai}
                  onChange={(e) => setUserForm({ ...userForm, SoDienThoai: e.target.value })}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Email đăng nhập:</label>
                <input
                  type="email"
                  placeholder="VD: pt.tuan@gym.com"
                  value={userForm.Email}
                  onChange={(e) => setUserForm({ ...userForm, Email: e.target.value })}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Mật khẩu:</label>
                <input
                  type="password"
                  placeholder="Nhập mật khẩu"
                  value={userForm.MatKhau}
                  onChange={(e) => setUserForm({ ...userForm, MatKhau: e.target.value })}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Vai trò:</label>
                <select
                  value={userForm.VaiTro}
                  onChange={(e) => setUserForm({ ...userForm, VaiTro: e.target.value })}
                  style={inputStyle}
                >
                  <option value="LeTan">Nhân viên Lễ tân (LeTan)</option>
                  <option value="PT">Huấn luyện viên (PT)</option>
                  <option value="Admin">Quản trị viên (Admin)</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" style={{ ...primaryBtnStyle, width: '100%' }}>
                  + Tạo tài khoản
                </button>
              </div>
            </form>

            {userMsg && (
              <div style={alertStyle(userMsg.ok)}>{userMsg.text}</div>
            )}
          </div>

          {/* Bộ lọc vai trò */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
            <h3 style={{ margin: 0 }}>Danh sách tài khoản ({users.length})</h3>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { key: 'ALL', label: 'Tất cả' },
                { key: 'LeTan', label: 'Lễ tân' },
                { key: 'PT', label: 'HLV (PT)' },
                { key: 'HoiVien', label: 'Hội viên' },
                { key: 'Admin', label: 'Admin' },
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => setRoleFilter(item.key)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    background: roleFilter === item.key ? '#0f172a' : '#fff',
                    color: roleFilter === item.key ? '#fff' : '#334155',
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={tableStyle}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={thTdStyle}>STT</th>
                  <th style={thTdStyle}>Họ tên</th>
                  <th style={thTdStyle}>Email</th>
                  <th style={thTdStyle}>Số điện thoại</th>
                  <th style={thTdStyle}>Vai trò</th>
                  <th style={thTdStyle}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u, idx) => (
                  <tr key={u.MaND}>
                    <td style={thTdStyle}>{idx + 1}</td>
                    <td style={thTdStyle}><strong>{u.HoTen}</strong></td>
                    <td style={thTdStyle}>{u.Email}</td>
                    <td style={thTdStyle}>{u.SoDienThoai}</td>
                    <td style={thTdStyle}>{roleBadge(u.VaiTro)}</td>
                    <td style={thTdStyle}>
                      {u.MaND === user.MaND ? (
                        <span style={{ color: '#64748b', fontSize: '13px' }}>Đang đăng nhập</span>
                      ) : (
                        <button
                          onClick={() => handleDeleteUser(u)}
                          style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                          Xóa
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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

const alertStyle = (ok) => ({
  marginTop: '14px',
  padding: '12px 16px',
  borderRadius: '6px',
  background: ok ? '#dcfce7' : '#fee2e2',
  color: ok ? '#166534' : '#991b1b',
  fontWeight: 'bold',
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