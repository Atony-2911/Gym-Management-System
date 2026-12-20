import { useEffect, useRef, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function QrPaymentModal({ paymentData, onClose, onSuccess }) {
  const [paid, setPaid] = useState(false);
  const [copied, setCopied] = useState(false);
  const onSuccessRef = useRef(onSuccess);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    if (!paymentData || paid) return;

    const timer = setInterval(async () => {
      try {
        const res = await fetch(`${API_URL}/api/thanhtoan/trangthai/${paymentData.maHoaDon}`);
        const data = await res.json();
        if (data.paid) {
          setPaid(true);
          clearInterval(timer);
          if (onSuccessRef.current) onSuccessRef.current(paymentData);
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời, chờ lượt kiểm tra tiếp theo
      }
    }, 3000);

    return () => clearInterval(timer);
  }, [paymentData, paid]);

  if (!paymentData) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(paymentData.maGiaoDich);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ margin: 0, color: '#0f172a' }}>Thanh toán Chuyển khoản VietQR</h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: '#e2e8f0', border: 'none', padding: '5px 10px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        {paid ? (
          <div style={{ textAlign: 'center', padding: '20px 10px' }}>
            <div style={{ fontSize: '48px', marginBottom: '10px' }}>✅</div>
            <h2 style={{ color: '#166534', marginBottom: '8px' }}>Thanh toán thành công!</h2>
            <p style={{ color: '#334155', marginBottom: '20px' }}>
              Hệ thống đã nhận đủ <strong>{Number(paymentData.soTien).toLocaleString('vi-VN')} VNĐ</strong> cho{' '}
              <strong>{paymentData.tenGoi}</strong> và tự động kích hoạt.
            </p>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: '10px 24px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              Hoàn tất
            </button>
          </div>
        ) : (
          <div>
            <p style={{ fontSize: '14px', color: '#475569', marginBottom: '12px' }}>
              Mở app Ngân hàng bất kỳ và quét mã bên dưới. Số tiền và nội dung đã được điền sẵn tự động.
            </p>

            <div style={{ textAlign: 'center', background: '#f8fafc', padding: '14px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '14px' }}>
              <img
                src={paymentData.qrUrl}
                alt="Mã VietQR thanh toán"
                style={{ width: '230px', maxWidth: '100%', height: 'auto', display: 'block', margin: '0 auto', borderRadius: '6px' }}
              />
            </div>

            <div style={{ fontSize: '14px', display: 'flex', flexDirection: 'column', gap: '6px', background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div><strong>Gói thanh toán:</strong> {paymentData.tenGoi}</div>
              <div>
                <strong>Số tiền:</strong>{' '}
                <span style={{ color: '#dc2626', fontWeight: 'bold', fontSize: '16px' }}>
                  {Number(paymentData.soTien).toLocaleString('vi-VN')} VNĐ
                </span>
              </div>
              <div><strong>Ngân hàng:</strong> {paymentData.bankCode}</div>
              <div><strong>Số tài khoản:</strong> {paymentData.bankAccount}</div>
              {paymentData.accountName && <div><strong>Chủ tài khoản:</strong> {paymentData.accountName}</div>}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span>
                  <strong>Nội dung CK:</strong>{' '}
                  <span style={{ color: '#2563eb', fontWeight: 'bold' }}>{paymentData.maGiaoDich}</span>
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  style={{ fontSize: '12px', padding: '3px 8px', background: '#dbeafe', color: '#1e40af', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                >
                  {copied ? 'Đã copy' : 'Copy'}
                </button>
              </div>
            </div>

            <div style={{ marginTop: '14px', padding: '10px 12px', background: '#fef9c3', color: '#854d0e', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' }}>
              ⏳ Đang chờ ngân hàng xác nhận tự động (giữ nguyên khung này)...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15, 23, 42, 0.65)',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  padding: '16px',
  zIndex: 1000,
};

const modalStyle = {
  background: '#ffffff',
  borderRadius: '12px',
  padding: '22px',
  width: '100%',
  maxWidth: '430px',
  maxHeight: '92vh',
  overflowY: 'auto',
  boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
};