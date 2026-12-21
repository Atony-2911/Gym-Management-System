const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { sql, getPool } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// Chuẩn giờ Việt Nam (UTC+7) dùng thống nhất cho toàn bộ truy vấn SQL
const VN_NOW = 'DATEADD(HOUR, 7, GETUTCDATE())';
const VN_TODAY = 'CAST(DATEADD(HOUR, 7, GETUTCDATE()) AS DATE)';

// ==================== GÓI TẬP & XÁC THỰC ====================

// 1. READ & SEARCH: Lấy danh sách gói tập (lọc theo tên gói nếu có keyword)
app.get('/api/goitap', async (req, res) => {
    try {
        const keyword = (req.query.keyword || '').trim();
        const pool = await getPool();
        let result;

        if (keyword !== '') {
            result = await pool.request()
                .input('keyword', sql.NVarChar, `%${keyword}%`)
                .query('SELECT * FROM DanhMucGoiTap WHERE TenGoi LIKE @keyword');
        } else {
            result = await pool.request().query('SELECT * FROM DanhMucGoiTap');
        }

        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. CREATE: Thêm gói tập mới (hỗ trợ SoBuoiPT, mặc định 0)
app.post('/api/goitap', async (req, res) => {
    try {
        const { TenGoi, MoTa, GiaTien, ThoiHanThang, SoBuoiPT = 0 } = req.body;
        const soBuoi = Math.max(0, parseInt(SoBuoiPT, 10) || 0);
        const pool = await getPool();
        await pool.request()
            .input('TenGoi', sql.NVarChar, TenGoi)
            .input('MoTa', sql.NVarChar, MoTa)
            .input('GiaTien', sql.Decimal(18, 0), GiaTien)
            .input('ThoiHanThang', sql.Int, ThoiHanThang)
            .input('SoBuoiPT', sql.Int, soBuoi)
            .query(`
                INSERT INTO DanhMucGoiTap (TenGoi, MoTa, GiaTien, ThoiHanThang, SoBuoiPT)
                VALUES (@TenGoi, @MoTa, @GiaTien, @ThoiHanThang, @SoBuoiPT)
            `);
        res.status(201).json({ message: 'Thêm gói tập thành công' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. UPDATE: Sửa thông tin gói tập theo MaGoi (giữ nguyên SoBuoiPT cũ nếu không gửi lên)
app.put('/api/goitap/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { TenGoi, MoTa, GiaTien, ThoiHanThang, SoBuoiPT } = req.body;
        const soBuoi =
            SoBuoiPT !== undefined && SoBuoiPT !== '' && SoBuoiPT !== null
                ? Math.max(0, parseInt(SoBuoiPT, 10) || 0)
                : null;

        const pool = await getPool();
        await pool.request()
            .input('MaGoi', sql.Int, id)
            .input('TenGoi', sql.NVarChar, TenGoi)
            .input('MoTa', sql.NVarChar, MoTa)
            .input('GiaTien', sql.Decimal(18, 0), GiaTien)
            .input('ThoiHanThang', sql.Int, ThoiHanThang)
            .input('SoBuoiPT', sql.Int, soBuoi)
            .query(`
                UPDATE DanhMucGoiTap
                SET TenGoi = @TenGoi,
                    MoTa = @MoTa,
                    GiaTien = @GiaTien,
                    ThoiHanThang = @ThoiHanThang,
                    SoBuoiPT = COALESCE(@SoBuoiPT, SoBuoiPT)
                WHERE MaGoi = @MaGoi
            `);
        res.json({ message: 'Cập nhật gói tập thành công' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. DELETE: Xóa gói tập theo MaGoi
app.delete('/api/goitap/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const pool = await getPool();
        await pool.request()
            .input('MaGoi', sql.Int, id)
            .query('DELETE FROM DanhMucGoiTap WHERE MaGoi = @MaGoi');
        res.json({ message: 'Xóa gói tập thành công' });
    } catch (err) {
        if (err.number === 547) {
            return res.status(400).json({ message: 'Không thể xóa gói tập này vì đã có hóa đơn liên kết!' });
        }
        res.status(500).json({ error: err.message });
    }
});

// 5. ĐĂNG KÝ tài khoản Hội viên mới
app.post('/api/auth/register', async (req, res) => {
    try {
        const { HoTen, SoDienThoai, Email, MatKhau } = req.body;
        const pool = await getPool();

        const check = await pool.request()
            .input('Email', sql.VarChar, Email.trim())
            .input('SoDienThoai', sql.VarChar, SoDienThoai.trim())
            .query('SELECT MaND FROM NguoiDung WHERE Email = @Email OR SoDienThoai = @SoDienThoai');

        if (check.recordset.length > 0) {
            return res.status(400).json({ message: 'Email hoặc số điện thoại đã tồn tại!' });
        }

        await pool.request()
            .input('HoTen', sql.NVarChar, HoTen.trim())
            .input('SoDienThoai', sql.VarChar, SoDienThoai.trim())
            .input('Email', sql.VarChar, Email.trim())
            .input('MatKhau', sql.VarChar, MatKhau)
            .query(`INSERT INTO NguoiDung (HoTen, SoDienThoai, Email, MatKhau, VaiTro)
                    VALUES (@HoTen, @SoDienThoai, @Email, @MatKhau, 'HoiVien')`);

        res.status(201).json({ message: 'Đăng ký thành công! Hãy đăng nhập.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 6. ĐĂNG NHẬP cho cả 4 vai trò (Admin, LeTan, PT, HoiVien)
app.post('/api/auth/login', async (req, res) => {
    try {
        const { Email, MatKhau } = req.body;
        const pool = await getPool();

        const result = await pool.request()
            .input('Email', sql.VarChar, Email.trim())
            .input('MatKhau', sql.VarChar, MatKhau)
            .query(`SELECT MaND, HoTen, Email, SoDienThoai, VaiTro
                    FROM NguoiDung
                    WHERE Email = @Email AND MatKhau = @MatKhau`);

        if (result.recordset.length === 0) {
            return res.status(401).json({ message: 'Sai email hoặc mật khẩu!' });
        }

        res.json({
            message: 'Đăng nhập thành công',
            user: result.recordset[0]
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== NGHIỆP VỤ LỄ TÂN ====================

// 7. Lấy danh sách tài khoản Hội viên (loại trừ tài khoản đại diện khách vãng lai)
app.get('/api/letan/hoivien', async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request().query(`
            SELECT MaND, HoTen, SoDienThoai, Email
            FROM NguoiDung
            WHERE VaiTro = 'HoiVien' AND Email <> 'vanglai@gym.com'
            ORDER BY MaND DESC
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 8. TÌM KIẾM THẺ HỘI VIÊN (đồng bộ theo ngày VN, loại trừ thẻ khách vãng lai)
app.get('/api/letan/the', async (req, res) => {
    try {
        const keyword = (req.query.keyword || '').trim();
        const pool = await getPool();
        const request = pool.request();

        let query = `
            SELECT t.MaThe, t.MaND, nd.HoTen, nd.SoDienThoai,
                   CONVERT(VARCHAR(10), t.NgayKichHoat, 23) AS NgayKichHoat,
                   CONVERT(VARCHAR(10), t.NgayHetHan, 23) AS NgayHetHan,
                   CASE
                       WHEN t.NgayHetHan < ${VN_TODAY} THEN N'Hết hạn'
                       ELSE N'Còn hạn'
                   END AS TrangThaiThucTe
            FROM TheHoiVien t
            JOIN NguoiDung nd ON t.MaND = nd.MaND
            WHERE nd.Email <> 'vanglai@gym.com'
        `;

        if (keyword !== '') {
            request.input('keyword', sql.NVarChar, `%${keyword}%`);
            query += `
                AND (CAST(t.MaThe AS NVARCHAR) LIKE @keyword
                     OR nd.HoTen LIKE @keyword
                     OR nd.SoDienThoai LIKE @keyword)
            `;
        }

        query += ' ORDER BY t.MaThe DESC';
        const result = await request.query(query);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 9. LẬP HÓA ĐƠN & CẤP MỚI / CỘNG DỒN HẠN THẺ (đồng bộ ngày/giờ VN)
app.post('/api/letan/hoadon', async (req, res) => {
    try {
        const { MaND_Mua, MaGoi, PhuongThucThanhToan } = req.body;
        const pool = await getPool();

        const pkgRes = await pool.request()
            .input('MaGoi', sql.Int, MaGoi)
            .query('SELECT GiaTien, ThoiHanThang, TenGoi FROM DanhMucGoiTap WHERE MaGoi = @MaGoi');

        if (pkgRes.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy gói tập!' });
        }
        const { GiaTien, ThoiHanThang } = pkgRes.recordset[0];

        await pool.request()
            .input('MaND_Mua', sql.Int, MaND_Mua)
            .input('MaGoi', sql.Int, MaGoi)
            .input('TongTien', sql.Decimal(18, 0), GiaTien)
            .input('PhuongThucThanhToan', sql.NVarChar, PhuongThucThanhToan || 'Tiền mặt')
            .query(`
                INSERT INTO HoaDonDangKy (MaND_Mua, MaGoi, NgayMua, TongTien, PhuongThucThanhToan)
                VALUES (@MaND_Mua, @MaGoi, GETUTCDATE(), @TongTien, @PhuongThucThanhToan)
            `);

        const cardRes = await pool.request()
            .input('MaND', sql.Int, MaND_Mua)
            .query('SELECT TOP 1 MaThe FROM TheHoiVien WHERE MaND = @MaND');

        if (cardRes.recordset.length > 0) {
            const maThe = cardRes.recordset[0].MaThe;
            await pool.request()
                .input('MaThe', sql.Int, maThe)
                .input('ThoiHanThang', sql.Int, ThoiHanThang)
                .query(`
                    UPDATE TheHoiVien
                    SET NgayKichHoat = CASE
                            WHEN NgayHetHan < ${VN_TODAY} THEN ${VN_TODAY}
                            ELSE NgayKichHoat
                        END,
                        NgayHetHan = CASE
                            WHEN NgayHetHan >= ${VN_TODAY} THEN DATEADD(MONTH, @ThoiHanThang, NgayHetHan)
                            ELSE DATEADD(MONTH, @ThoiHanThang, ${VN_TODAY})
                        END,
                        TrangThai = N'Còn hạn'
                    WHERE MaThe = @MaThe
                `);
            res.status(201).json({ message: `Lập hóa đơn thành công! Đã gia hạn thêm ${ThoiHanThang} tháng cho thẻ #${maThe}.` });
        } else {
            await pool.request()
                .input('MaND', sql.Int, MaND_Mua)
                .input('ThoiHanThang', sql.Int, ThoiHanThang)
                .query(`
                    INSERT INTO TheHoiVien (MaND, NgayKichHoat, NgayHetHan, TrangThai)
                    VALUES (@MaND, ${VN_TODAY}, DATEADD(MONTH, @ThoiHanThang, ${VN_TODAY}), N'Còn hạn')
                `);
            res.status(201).json({ message: `Lập hóa đơn thành công! Đã cấp thẻ hội viên mới (${ThoiHanThang} tháng).` });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 10. CHECK-IN / CHECK-OUT BẰNG MÃ THẺ (hoặc quét mã QR)
app.post('/api/letan/checkin', async (req, res) => {
    try {
        const maTheInt = parseInt(req.body.MaThe, 10);
        if (isNaN(maTheInt)) {
            return res.status(400).json({ message: 'Mã thẻ phải là số hợp lệ!' });
        }

        const pool = await getPool();

        const cardRes = await pool.request()
            .input('MaThe', sql.Int, maTheInt)
            .query(`
                SELECT t.MaThe, t.NgayHetHan, t.TrangThai, nd.HoTen,
                       CASE WHEN t.NgayHetHan < ${VN_TODAY} THEN 1 ELSE 0 END AS DaHetHan
                FROM TheHoiVien t
                JOIN NguoiDung nd ON t.MaND = nd.MaND
                WHERE t.MaThe = @MaThe
            `);

        if (cardRes.recordset.length === 0) {
            return res.status(404).json({ message: `Không tìm thấy thẻ hội viên mã #${maTheInt}!` });
        }

        const card = cardRes.recordset[0];
        if (card.DaHetHan === 1 || card.TrangThai === 'Hết hạn') {
            return res.status(400).json({
                message: `CHẶN VÀO: Thẻ #${maTheInt} của ${card.HoTen} đã hết hạn! Vui lòng gia hạn gói tập.`
            });
        }

        const activeRes = await pool.request()
            .input('MaThe', sql.Int, maTheInt)
            .query(`
                SELECT TOP 1 MaCheckIn
                FROM LichSuCheckIn
                WHERE MaThe = @MaThe AND ThoiGianRa IS NULL
                ORDER BY MaCheckIn DESC
            `);

        if (activeRes.recordset.length > 0) {
            const maCheckIn = activeRes.recordset[0].MaCheckIn;
            await pool.request()
                .input('MaCheckIn', sql.Int, maCheckIn)
                .query('UPDATE LichSuCheckIn SET ThoiGianRa = GETUTCDATE() WHERE MaCheckIn = @MaCheckIn');

            return res.json({
                action: 'checkout',
                message: `CHECK-OUT thành công cho ${card.HoTen} (Thẻ #${maTheInt}). Hẹn gặp lại!`
            });
        } else {
            await pool.request()
                .input('MaThe', sql.Int, maTheInt)
                .query('INSERT INTO LichSuCheckIn (MaThe, ThoiGianVao) VALUES (@MaThe, GETUTCDATE())');

            return res.json({
                action: 'checkin',
                message: `CHECK-IN thành công! Chào mừng ${card.HoTen} (Thẻ #${maTheInt}) vào tập.`
            });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 11. Lấy lịch sử Check-in / Check-out gần nhất của Hội viên (loại trừ khách vãng lai)
app.get('/api/letan/checkin-history', async (req, res) => {
    try {
        const pool = await getPool();
        const result = await pool.request().query(`
            SELECT TOP 20 ls.MaCheckIn, ls.MaThe, nd.HoTen, ls.ThoiGianVao, ls.ThoiGianRa
            FROM LichSuCheckIn ls
            JOIN TheHoiVien t ON ls.MaThe = t.MaThe
            JOIN NguoiDung nd ON t.MaND = nd.MaND
            WHERE nd.Email <> 'vanglai@gym.com'
            ORDER BY ls.MaCheckIn DESC
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== NGHIỆP VỤ HỘI VIÊN ====================

// 12. Lấy thông tin tổng quan của Hội viên (kèm thống kê buổi tập PT Được / Đã / Còn lại)
app.get('/api/hoivien/tongquan/:maND', async (req, res) => {
    try {
        const maND = parseInt(req.params.maND, 10);
        if (isNaN(maND)) {
            return res.status(400).json({ message: 'Mã người dùng không hợp lệ!' });
        }

        const pool = await getPool();

        const cardRes = await pool.request()
            .input('MaND', sql.Int, maND)
            .query(`
                SELECT TOP 1 MaThe,
                       CONVERT(VARCHAR(10), NgayKichHoat, 23) AS NgayKichHoat,
                       CONVERT(VARCHAR(10), NgayHetHan, 23) AS NgayHetHan,
                       CASE
                           WHEN NgayHetHan < ${VN_TODAY} THEN N'Hết hạn'
                           ELSE N'Còn hạn'
                       END AS TrangThaiThucTe,
                       DATEDIFF(DAY, ${VN_TODAY}, NgayHetHan) AS SoNgayConLai
                FROM TheHoiVien
                WHERE MaND = @MaND
                ORDER BY MaThe DESC
            `);

        // Lấy danh sách hóa đơn đã thanh toán kèm SoBuoiPT (sắp xếp cũ -> mới để tính FIFO)
        const invoiceRes = await pool.request()
            .input('MaND', sql.Int, maND)
            .query(`
                SELECT hd.MaHoaDon, hd.NgayMua, hd.TongTien, hd.PhuongThucThanhToan,
                       gt.TenGoi, gt.ThoiHanThang, ISNULL(gt.SoBuoiPT, 0) AS SoBuoiPT
                FROM HoaDonDangKy hd
                JOIN DanhMucGoiTap gt ON hd.MaGoi = gt.MaGoi
                WHERE hd.MaND_Mua = @MaND AND hd.TrangThaiThanhToan = N'Đã thanh toán'
                ORDER BY hd.NgayMua ASC, hd.MaHoaDon ASC
            `);

        // Đếm số buổi PT đã hoàn thành và đang chờ tập của hội viên
        const ptCountRes = await pool.request()
            .input('MaND', sql.Int, maND)
            .query(`
                SELECT
                    ISNULL(SUM(CASE WHEN TrangThaiBooking = N'Hoàn thành' THEN 1 ELSE 0 END), 0) AS TongDaTap,
                    ISNULL(SUM(CASE WHEN TrangThaiBooking = N'Chờ tập' THEN 1 ELSE 0 END), 0) AS TongDangCho
                FROM DatLichPT
                WHERE MaND_HoiVien = @MaND
            `);

        const checkinRes = await pool.request()
            .input('MaND', sql.Int, maND)
            .query(`
                SELECT TOP 20 ls.MaCheckIn, ls.MaThe, ls.ThoiGianVao, ls.ThoiGianRa
                FROM LichSuCheckIn ls
                JOIN TheHoiVien t ON ls.MaThe = t.MaThe
                WHERE t.MaND = @MaND
                ORDER BY ls.MaCheckIn DESC
            `);

        const tongDaTap = Number(ptCountRes.recordset[0]?.TongDaTap || 0);
        const tongDangCho = Number(ptCountRes.recordset[0]?.TongDangCho || 0);

        // Phân bổ FIFO: gói mua trước trừ buổi PT trước
        let remDaTap = tongDaTap;
        let remDangCho = tongDangCho;
        let tongDuocTap = 0;

        const invoicesWithPT = invoiceRes.recordset.map((hd) => {
            const duocTap = Number(hd.SoBuoiPT || 0);
            tongDuocTap += duocTap;

            const daTap = Math.min(duocTap, remDaTap);
            remDaTap -= daTap;

            const conSauDaTap = duocTap - daTap;
            const dangCho = Math.min(conSauDaTap, remDangCho);
            remDangCho -= dangCho;

            const conLai = duocTap - daTap - dangCho;

            return {
                ...hd,
                SoBuoiPT: duocTap,
                DaTapPT: daTap,
                DangChoPT: dangCho,
                ConLaiPT: conLai
            };
        }).reverse(); // Đảo ngược lại để hiển thị hóa đơn mới nhất lên đầu bảng

        const ptSummary = {
            tongDuocTap,
            tongDaTap,
            tongDangCho,
            tongConLai: Math.max(0, tongDuocTap - tongDaTap - tongDangCho)
        };

        res.json({
            card: cardRes.recordset[0] || null,
            invoices: invoicesWithPT,
            checkins: checkinRes.recordset,
            ptSummary
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== NGHIỆP VỤ ĐẶT LỊCH PT ====================

// 13. PT xem danh sách ca dạy của mình (trả kèm SoPhutConLai để nhận diện ca đã qua giờ)
app.get('/api/pt/calam/:maPT', async (req, res) => {
    try {
        const maPT = parseInt(req.params.maPT, 10);
        if (isNaN(maPT)) {
            return res.status(400).json({ message: 'Mã PT không hợp lệ!' });
        }

        const pool = await getPool();
        const result = await pool.request()
            .input('MaND_PT', sql.Int, maPT)
            .query(`
                SELECT p.MaCaTap,
                       CONVERT(VARCHAR(10), p.NgayTap, 23) AS NgayTap,
                       CONVERT(VARCHAR(5), p.GioBatDau, 108) AS GioBatDau,
                       CONVERT(VARCHAR(5), p.GioKetThuc, 108) AS GioKetThuc,
                       p.TrangThai,
                       DATEDIFF(
                           MINUTE,
                           ${VN_NOW},
                           DATEADD(MINUTE, DATEDIFF(MINUTE, '00:00:00', p.GioBatDau), CAST(p.NgayTap AS DATETIME))
                       ) AS SoPhutConLai,
                       d.MaDatLich,
                       d.TrangThaiBooking,
                       hv.HoTen AS HoTenHoiVien,
                       hv.SoDienThoai AS SdtHoiVien
                FROM PhienLichTapPT p
                LEFT JOIN DatLichPT d
                       ON p.MaCaTap = d.MaCaTap AND d.TrangThaiBooking <> N'Đã hủy'
                LEFT JOIN NguoiDung hv ON d.MaND_HoiVien = hv.MaND
                WHERE p.MaND_PT = @MaND_PT
                ORDER BY p.NgayTap DESC, p.GioBatDau DESC
            `);

        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 14. PT tạo ca rảnh mới (cố định 60 phút, chặn quá khứ và chặn trùng ca)
app.post('/api/pt/calam', async (req, res) => {
    try {
        const { MaND_PT, NgayTap, GioBatDau } = req.body;
        if (!MaND_PT || !NgayTap || !GioBatDau) {
            return res.status(400).json({ message: 'Vui lòng nhập đầy đủ ngày tập và giờ bắt đầu!' });
        }

        const parts = GioBatDau.split(':').map(Number);
        if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) {
            return res.status(400).json({ message: 'Giờ bắt đầu không hợp lệ!' });
        }
        const [hour, minute] = parts;
        if (hour < 6 || hour > 21) {
            return res.status(400).json({ message: 'Giờ mở ca chỉ nằm trong khung hoạt động 06:00 - 21:00!' });
        }

        const gioBatDauSql = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;
        const gioKetThucSql = `${String(hour + 1).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;

        const pool = await getPool();

        const timeCheck = await pool.request()
            .input('NgayTap', sql.Date, NgayTap)
            .input('GioBatDau', sql.VarChar, gioBatDauSql)
            .query(`
                SELECT DATEDIFF(
                    MINUTE,
                    ${VN_NOW},
                    DATEADD(MINUTE, DATEDIFF(MINUTE, '00:00:00', CAST(@GioBatDau AS TIME)), CAST(@NgayTap AS DATETIME))
                ) AS SoPhutConLai
            `);

        if (timeCheck.recordset[0].SoPhutConLai <= 0) {
            return res.status(400).json({ message: 'Không thể tạo ca tập trong quá khứ!' });
        }

        const overlapCheck = await pool.request()
            .input('MaND_PT', sql.Int, MaND_PT)
            .input('NgayTap', sql.Date, NgayTap)
            .input('GioBatDau', sql.VarChar, gioBatDauSql)
            .input('GioKetThuc', sql.VarChar, gioKetThucSql)
            .query(`
                SELECT TOP 1 MaCaTap
                FROM PhienLichTapPT
                WHERE MaND_PT = @MaND_PT
                  AND NgayTap = @NgayTap
                  AND GioBatDau < CAST(@GioKetThuc AS TIME)
                  AND GioKetThuc > CAST(@GioBatDau AS TIME)
            `);

        if (overlapCheck.recordset.length > 0) {
            return res.status(400).json({ message: 'Khung giờ này bị trùng với một ca tập khác bạn đã tạo!' });
        }

        await pool.request()
            .input('MaND_PT', sql.Int, MaND_PT)
            .input('NgayTap', sql.Date, NgayTap)
            .input('GioBatDau', sql.VarChar, gioBatDauSql)
            .input('GioKetThuc', sql.VarChar, gioKetThucSql)
            .query(`
                INSERT INTO PhienLichTapPT (MaND_PT, NgayTap, GioBatDau, GioKetThuc, TrangThai)
                VALUES (@MaND_PT, @NgayTap, CAST(@GioBatDau AS TIME), CAST(@GioKetThuc AS TIME), N'Trống')
            `);

        res.status(201).json({
            message: `Tạo ca rảnh thành công (${gioBatDauSql.slice(0, 5)} - ${gioKetThucSql.slice(0, 5)} ngày ${NgayTap})!`
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 15. PT xóa ca tập còn Trống
app.delete('/api/pt/calam/:maCaTap', async (req, res) => {
    try {
        const maCaTap = parseInt(req.params.maCaTap, 10);
        const pool = await getPool();

        const checkRes = await pool.request()
            .input('MaCaTap', sql.Int, maCaTap)
            .query('SELECT TrangThai FROM PhienLichTapPT WHERE MaCaTap = @MaCaTap');

        if (checkRes.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy ca tập!' });
        }
        if (checkRes.recordset[0].TrangThai !== 'Trống') {
            return res.status(400).json({ message: 'Không thể xóa ca đã có hội viên đặt!' });
        }

        await pool.request()
            .input('MaCaTap', sql.Int, maCaTap)
            .query("DELETE FROM DatLichPT WHERE MaCaTap = @MaCaTap AND TrangThaiBooking = N'Đã hủy'");

        await pool.request()
            .input('MaCaTap', sql.Int, maCaTap)
            .query("DELETE FROM PhienLichTapPT WHERE MaCaTap = @MaCaTap AND TrangThai = N'Trống'");

        res.json({ message: 'Đã xóa ca trống thành công!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 16. PT xác nhận Hoàn thành buổi tập
app.put('/api/pt/hoanthanh/:maDatLich', async (req, res) => {
    try {
        const maDatLich = parseInt(req.params.maDatLich, 10);
        const pool = await getPool();

        const result = await pool.request()
            .input('MaDatLich', sql.Int, maDatLich)
            .query(`
                UPDATE DatLichPT
                SET TrangThaiBooking = N'Hoàn thành'
                WHERE MaDatLich = @MaDatLich AND TrangThaiBooking = N'Chờ tập'
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(400).json({ message: 'Lịch đặt này không ở trạng thái Chờ tập!' });
        }

        res.json({ message: 'Đã xác nhận hoàn thành buổi tập!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 17. HỘI VIÊN TÌM KIẾM LỊCH PT TRỐNG (chỉ hiện các ca chưa quá giờ)
app.get('/api/datlich/trong', async (req, res) => {
    try {
        const keyword = (req.query.keyword || '').trim();
        const ngayTap = (req.query.ngayTap || '').trim();
        const pool = await getPool();
        const request = pool.request();

        let query = `
            SELECT p.MaCaTap, p.MaND_PT, pt.HoTen AS TenPT, pt.SoDienThoai AS SdtPT,
                   CONVERT(VARCHAR(10), p.NgayTap, 23) AS NgayTap,
                   CONVERT(VARCHAR(5), p.GioBatDau, 108) AS GioBatDau,
                   CONVERT(VARCHAR(5), p.GioKetThuc, 108) AS GioKetThuc,
                   p.TrangThai
            FROM PhienLichTapPT p
            JOIN NguoiDung pt ON p.MaND_PT = pt.MaND
            WHERE p.TrangThai = N'Trống'
              AND DATEADD(MINUTE, DATEDIFF(MINUTE, '00:00:00', p.GioBatDau), CAST(p.NgayTap AS DATETIME)) > ${VN_NOW}
        `;

        if (keyword !== '') {
            request.input('keyword', sql.NVarChar, `%${keyword}%`);
            query += ' AND pt.HoTen LIKE @keyword';
        }
        if (ngayTap !== '') {
            request.input('ngayTap', sql.Date, ngayTap);
            query += ' AND p.NgayTap = @ngayTap';
        }

        query += ' ORDER BY p.NgayTap ASC, p.GioBatDau ASC';
        const result = await request.query(query);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 18. HỘI VIÊN ĐẶT LỊCH PT (có kiểm tra hạn thẻ và số buổi PT còn lại)
app.post('/api/datlich', async (req, res) => {
    try {
        const { MaCaTap, MaND_HoiVien } = req.body;
        const pool = await getPool();

        const cardRes = await pool.request()
            .input('MaND', sql.Int, MaND_HoiVien)
            .query(`
                SELECT TOP 1 MaThe
                FROM TheHoiVien
                WHERE MaND = @MaND
                  AND NgayHetHan >= ${VN_TODAY}
                  AND TrangThai <> N'Hết hạn'
            `);

        if (cardRes.recordset.length === 0) {
            return res.status(400).json({
                message: 'Bạn cần có thẻ hội viên còn hạn mới được đặt lịch PT! Vui lòng liên hệ Quầy Lễ tân.'
            });
        }

        // Kiểm tra số buổi tập PT còn lại từ các gói đã thanh toán
        const ptQuotaRes = await pool.request()
            .input('MaND_HoiVien', sql.Int, MaND_HoiVien)
            .query(`
                SELECT
                    ISNULL((
                        SELECT SUM(ISNULL(gt.SoBuoiPT, 0))
                        FROM HoaDonDangKy hd
                        JOIN DanhMucGoiTap gt ON hd.MaGoi = gt.MaGoi
                        WHERE hd.MaND_Mua = @MaND_HoiVien AND hd.TrangThaiThanhToan = N'Đã thanh toán'
                    ), 0) AS TongDuocTap,
                    ISNULL((
                        SELECT COUNT(*)
                        FROM DatLichPT
                        WHERE MaND_HoiVien = @MaND_HoiVien
                          AND TrangThaiBooking IN (N'Chờ tập', N'Hoàn thành')
                    ), 0) AS TongDaDung
            `);

        const { TongDuocTap, TongDaDung } = ptQuotaRes.recordset[0];
        if (TongDuocTap - TongDaDung <= 0) {
            return res.status(400).json({
                message: 'Bạn đã hết số buổi tập với PT! Vui lòng mua hoặc gia hạn gói có tặng buổi PT.'
            });
        }

        const slotRes = await pool.request()
            .input('MaCaTap', sql.Int, MaCaTap)
            .query(`
                SELECT MaCaTap, NgayTap, GioBatDau, GioKetThuc, TrangThai,
                       DATEDIFF(
                           MINUTE,
                           ${VN_NOW},
                           DATEADD(MINUTE, DATEDIFF(MINUTE, '00:00:00', GioBatDau), CAST(NgayTap AS DATETIME))
                       ) AS SoPhutConLai
                FROM PhienLichTapPT
                WHERE MaCaTap = @MaCaTap
            `);

        if (slotRes.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy ca tập này!' });
        }
        const slot = slotRes.recordset[0];
        if (slot.TrangThai !== 'Trống') {
            return res.status(400).json({ message: 'Ca tập này đã có hội viên khác đặt!' });
        }
        if (slot.SoPhutConLai <= 0) {
            return res.status(400).json({ message: 'Ca tập này đã quá giờ bắt đầu!' });
        }

        const memberOverlap = await pool.request()
            .input('MaND_HoiVien', sql.Int, MaND_HoiVien)
            .input('MaCaTap', sql.Int, MaCaTap)
            .query(`
                SELECT TOP 1 d.MaDatLich
                FROM DatLichPT d
                JOIN PhienLichTapPT p1 ON d.MaCaTap = p1.MaCaTap
                JOIN PhienLichTapPT p2 ON p2.MaCaTap = @MaCaTap
                WHERE d.MaND_HoiVien = @MaND_HoiVien
                  AND d.TrangThaiBooking = N'Chờ tập'
                  AND p1.NgayTap = p2.NgayTap
                  AND p1.GioBatDau < p2.GioKetThuc
                  AND p1.GioKetThuc > p2.GioBatDau
            `);

        if (memberOverlap.recordset.length > 0) {
            return res.status(400).json({ message: 'Bạn đã có một lịch tập PT khác bị trùng khung giờ này!' });
        }

        const updateSlot = await pool.request()
            .input('MaCaTap', sql.Int, MaCaTap)
            .query("UPDATE PhienLichTapPT SET TrangThai = N'Đã đặt' WHERE MaCaTap = @MaCaTap AND TrangThai = N'Trống'");

        if (updateSlot.rowsAffected[0] === 0) {
            return res.status(409).json({ message: 'Ca tập này vừa có người khác đặt!' });
        }

        await pool.request()
            .input('MaCaTap', sql.Int, MaCaTap)
            .input('MaND_HoiVien', sql.Int, MaND_HoiVien)
            .query(`
                INSERT INTO DatLichPT (MaCaTap, MaND_HoiVien, NgayDat, TrangThaiBooking)
                VALUES (@MaCaTap, @MaND_HoiVien, GETUTCDATE(), N'Chờ tập')
            `);

        res.status(201).json({ message: 'Đặt lịch tập PT thành công!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 19. Lấy danh sách lịch PT đã đặt của Hội viên (trả kèm SoPhutConLai)
app.get('/api/datlich/hoivien/:maND', async (req, res) => {
    try {
        const maND = parseInt(req.params.maND, 10);
        const pool = await getPool();
        const result = await pool.request()
            .input('MaND_HoiVien', sql.Int, maND)
            .query(`
                SELECT d.MaDatLich, d.MaCaTap, d.NgayDat, d.TrangThaiBooking,
                       pt.HoTen AS TenPT, pt.SoDienThoai AS SdtPT,
                       CONVERT(VARCHAR(10), p.NgayTap, 23) AS NgayTap,
                       CONVERT(VARCHAR(5), p.GioBatDau, 108) AS GioBatDau,
                       CONVERT(VARCHAR(5), p.GioKetThuc, 108) AS GioKetThuc,
                       DATEDIFF(
                           MINUTE,
                           ${VN_NOW},
                           DATEADD(MINUTE, DATEDIFF(MINUTE, '00:00:00', p.GioBatDau), CAST(p.NgayTap AS DATETIME))
                       ) AS SoPhutConLai
                FROM DatLichPT d
                JOIN PhienLichTapPT p ON d.MaCaTap = p.MaCaTap
                JOIN NguoiDung pt ON p.MaND_PT = pt.MaND
                WHERE d.MaND_HoiVien = @MaND_HoiVien
                ORDER BY d.MaDatLich DESC
            `);

        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 20. HỘI VIÊN HỦY LỊCH PT (tách rõ lỗi quá giờ và lỗi dưới 2 tiếng)
app.put('/api/datlich/huy/:maDatLich', async (req, res) => {
    try {
        const maDatLich = parseInt(req.params.maDatLich, 10);
        const { MaND_HoiVien } = req.body;
        const pool = await getPool();

        const bookingRes = await pool.request()
            .input('MaDatLich', sql.Int, maDatLich)
            .query(`
                SELECT d.MaDatLich, d.MaCaTap, d.MaND_HoiVien, d.TrangThaiBooking,
                       DATEDIFF(
                           MINUTE,
                           ${VN_NOW},
                           DATEADD(MINUTE, DATEDIFF(MINUTE, '00:00:00', p.GioBatDau), CAST(p.NgayTap AS DATETIME))
                       ) AS SoPhutConLai
                FROM DatLichPT d
                JOIN PhienLichTapPT p ON d.MaCaTap = p.MaCaTap
                WHERE d.MaDatLich = @MaDatLich
            `);

        if (bookingRes.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy lịch đặt này!' });
        }

        const booking = bookingRes.recordset[0];
        if (MaND_HoiVien && booking.MaND_HoiVien !== Number(MaND_HoiVien)) {
            return res.status(403).json({ message: 'Bạn không có quyền hủy lịch của người khác!' });
        }
        if (booking.TrangThaiBooking !== 'Chờ tập') {
            return res.status(400).json({ message: 'Chỉ có thể hủy lịch đang ở trạng thái Chờ tập!' });
        }
        if (booking.SoPhutConLai <= 0) {
            return res.status(400).json({
                message: 'Buổi tập đã bắt đầu hoặc đã qua giờ, không thể hủy!'
            });
        }
        if (booking.SoPhutConLai < 120) {
            return res.status(400).json({
                message: 'Không thể hủy! Quy định chỉ cho phép hủy lịch trước giờ tập tối thiểu 2 tiếng.'
            });
        }

        await pool.request()
            .input('MaDatLich', sql.Int, maDatLich)
            .query("UPDATE DatLichPT SET TrangThaiBooking = N'Đã hủy' WHERE MaDatLich = @MaDatLich");

        await pool.request()
            .input('MaCaTap', sql.Int, booking.MaCaTap)
            .query("UPDATE PhienLichTapPT SET TrangThai = N'Trống' WHERE MaCaTap = @MaCaTap");

        res.json({ message: 'Hủy lịch thành công! Ca tập đã được mở lại trạng thái Trống.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== QUẢN LÝ KHÁCH VÃNG LAI (VÉ NGÀY - 7 BẢNG) ====================

// 21. Lấy giá vé ngày hiện tại, thống kê hôm nay và danh sách lượt tập khách vãng lai
app.get('/api/letan/vanglai', async (req, res) => {
    try {
        const pool = await getPool();

        const pkgRes = await pool.request().query(`
            SELECT TOP 1 MaGoi, TenGoi, GiaTien
            FROM DanhMucGoiTap
            WHERE ThoiHanThang = 0
            ORDER BY MaGoi ASC
        `);

        const listRes = await pool.request().query(`
            SELECT TOP 30 ls.MaCheckIn, ls.ThoiGianVao, ls.ThoiGianRa
            FROM LichSuCheckIn ls
            JOIN TheHoiVien t ON ls.MaThe = t.MaThe
            JOIN NguoiDung nd ON t.MaND = nd.MaND
            WHERE nd.Email = 'vanglai@gym.com'
            ORDER BY ls.MaCheckIn DESC
        `);

        const statsRes = await pool.request().query(`
            SELECT COUNT(*) AS SoLuotHomNay,
                   ISNULL(SUM(hd.TongTien), 0) AS DoanhThuHomNay
            FROM HoaDonDangKy hd
            JOIN NguoiDung nd ON hd.MaND_Mua = nd.MaND
            WHERE nd.Email = 'vanglai@gym.com'
              AND CAST(DATEADD(HOUR, 7, hd.NgayMua) AS DATE) = ${VN_TODAY}
              AND hd.TrangThaiThanhToan = N'Đã thanh toán'
        `);

        const activeRes = await pool.request().query(`
            SELECT COUNT(*) AS DangTap
            FROM LichSuCheckIn ls
            JOIN TheHoiVien t ON ls.MaThe = t.MaThe
            JOIN NguoiDung nd ON t.MaND = nd.MaND
            WHERE nd.Email = 'vanglai@gym.com' AND ls.ThoiGianRa IS NULL
        `);

        res.json({
            ticket: pkgRes.recordset[0] || null,
            list: listRes.recordset,
            stats: {
                SoLuotHomNay: statsRes.recordset[0].SoLuotHomNay,
                DoanhThuHomNay: statsRes.recordset[0].DoanhThuHomNay,
                DangTap: activeRes.recordset[0].DangTap
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 22. Bán vé ngày & Check-in 1 chạm (ghi vào HoaDonDangKy + LichSuCheckIn)
app.post('/api/letan/vanglai', async (req, res) => {
    try {
        const phuongThuc = req.body.PhuongThucThanhToan || 'Tiền mặt';
        const pool = await getPool();

        const guestRes = await pool.request().query(`
            SELECT TOP 1 nd.MaND, t.MaThe
            FROM NguoiDung nd
            JOIN TheHoiVien t ON nd.MaND = t.MaND
            WHERE nd.Email = 'vanglai@gym.com'
        `);

        const pkgRes = await pool.request().query(`
            SELECT TOP 1 MaGoi, GiaTien
            FROM DanhMucGoiTap
            WHERE ThoiHanThang = 0
            ORDER BY MaGoi ASC
        `);

        if (guestRes.recordset.length === 0 || pkgRes.recordset.length === 0) {
            return res.status(400).json({
                message: 'Chưa khởi tạo dữ liệu gói Vé ngày hoặc thẻ Khách vãng lai trong SQL!'
            });
        }

        const { MaND, MaThe } = guestRes.recordset[0];
        const { MaGoi, GiaTien } = pkgRes.recordset[0];

        await pool.request()
            .input('MaND_Mua', sql.Int, MaND)
            .input('MaGoi', sql.Int, MaGoi)
            .input('TongTien', sql.Decimal(18, 0), GiaTien)
            .input('PhuongThucThanhToan', sql.NVarChar, phuongThuc)
            .query(`
                INSERT INTO HoaDonDangKy (MaND_Mua, MaGoi, NgayMua, TongTien, PhuongThucThanhToan)
                VALUES (@MaND_Mua, @MaGoi, GETUTCDATE(), @TongTien, @PhuongThucThanhToan)
            `);

        await pool.request()
            .input('MaThe', sql.Int, MaThe)
            .query('INSERT INTO LichSuCheckIn (MaThe, ThoiGianVao) VALUES (@MaThe, GETUTCDATE())');

        res.status(201).json({
            message: `Bán vé ngày (${Number(GiaTien).toLocaleString('vi-VN')} VNĐ - ${phuongThuc}) và Check-in thành công!`
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 23. Check-out lượt khách vãng lai khi tập xong
app.put('/api/letan/vanglai/checkout/:maCheckIn', async (req, res) => {
    try {
        const maCheckIn = parseInt(req.params.maCheckIn, 10);
        if (isNaN(maCheckIn)) {
            return res.status(400).json({ message: 'Mã lượt không hợp lệ!' });
        }

        const pool = await getPool();
        const result = await pool.request()
            .input('MaCheckIn', sql.Int, maCheckIn)
            .query(`
                UPDATE LichSuCheckIn
                SET ThoiGianRa = GETUTCDATE()
                WHERE MaCheckIn = @MaCheckIn AND ThoiGianRa IS NULL
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(400).json({ message: 'Lượt khách này đã Check-out trước đó!' });
        }

        res.json({ message: 'Đã xác nhận Check-out cho khách vãng lai!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== NGHIỆP VỤ QUẢN TRỊ (ADMIN) ====================

// 24. Thống kê tổng quan phòng tập (Doanh thu, Hội viên, Check-in, 10 hóa đơn gần nhất)
app.get('/api/admin/thongke', async (req, res) => {
    try {
        const pool = await getPool();

        const revRes = await pool.request().query(`
            SELECT
                ISNULL(SUM(TongTien), 0) AS TongDoanhThu,
                ISNULL(SUM(CASE WHEN CAST(DATEADD(HOUR, 7, NgayMua) AS DATE) = ${VN_TODAY} THEN TongTien ELSE 0 END), 0) AS DoanhThuHomNay,
                COUNT(*) AS TongHoaDon
            FROM HoaDonDangKy
            WHERE TrangThaiThanhToan = N'Đã thanh toán'
        `);

        const memberRes = await pool.request().query(`
            SELECT
                (SELECT COUNT(*) FROM NguoiDung WHERE VaiTro = 'HoiVien' AND Email <> 'vanglai@gym.com') AS TongHoiVien,
                (SELECT COUNT(DISTINCT t.MaND)
                 FROM TheHoiVien t
                 JOIN NguoiDung nd ON t.MaND = nd.MaND
                 WHERE nd.Email <> 'vanglai@gym.com'
                   AND t.NgayHetHan >= ${VN_TODAY}
                   AND t.TrangThai <> N'Hết hạn') AS HoiVienConHan,
                (SELECT COUNT(*) FROM NguoiDung WHERE VaiTro IN ('LeTan', 'PT')) AS TongNhanVien
        `);

        const checkinRes = await pool.request().query(`
            SELECT
                COUNT(CASE WHEN CAST(DATEADD(HOUR, 7, ThoiGianVao) AS DATE) = ${VN_TODAY} THEN 1 END) AS LuotCheckInHomNay,
                COUNT(CASE WHEN ThoiGianRa IS NULL THEN 1 END) AS DangTapHienTai
            FROM LichSuCheckIn
        `);

        const recentInvoicesRes = await pool.request().query(`
            SELECT TOP 10 hd.MaHoaDon, nd.HoTen, gt.TenGoi, hd.NgayMua, hd.TongTien, hd.PhuongThucThanhToan
            FROM HoaDonDangKy hd
            JOIN NguoiDung nd ON hd.MaND_Mua = nd.MaND
            JOIN DanhMucGoiTap gt ON hd.MaGoi = gt.MaGoi
            WHERE hd.TrangThaiThanhToan = N'Đã thanh toán'
            ORDER BY hd.MaHoaDon DESC
        `);

        res.json({
            revenue: revRes.recordset[0],
            members: memberRes.recordset[0],
            checkins: checkinRes.recordset[0],
            recentInvoices: recentInvoicesRes.recordset
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 25. Lấy danh sách tài khoản hệ thống (có lọc theo VaiTro, ẩn tài khoản đại diện vãng lai)
app.get('/api/admin/users', async (req, res) => {
    try {
        const vaiTro = (req.query.vaiTro || '').trim();
        const pool = await getPool();
        const request = pool.request();

        let query = `
            SELECT MaND, HoTen, SoDienThoai, Email, VaiTro
            FROM NguoiDung
            WHERE Email <> 'vanglai@gym.com'
        `;

        if (vaiTro !== '' && vaiTro !== 'ALL') {
            request.input('VaiTro', sql.VarChar, vaiTro);
            query += ' AND VaiTro = @VaiTro';
        }

        query += ' ORDER BY MaND DESC';
        const result = await request.query(query);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 26. Admin tạo tài khoản nhân viên mới (Lễ tân / PT / Admin)
app.post('/api/admin/users', async (req, res) => {
    try {
        const { HoTen, SoDienThoai, Email, MatKhau, VaiTro } = req.body;
        if (!HoTen || !SoDienThoai || !Email || !MatKhau || !VaiTro) {
            return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin tài khoản!' });
        }

        const allowedRoles = ['LeTan', 'PT', 'Admin'];
        if (!allowedRoles.includes(VaiTro)) {
            return res.status(400).json({ message: 'Vai trò không hợp lệ (chỉ nhận LeTan, PT, Admin)!' });
        }

        const pool = await getPool();

        const check = await pool.request()
            .input('Email', sql.VarChar, Email.trim())
            .input('SoDienThoai', sql.VarChar, SoDienThoai.trim())
            .query('SELECT MaND FROM NguoiDung WHERE Email = @Email OR SoDienThoai = @SoDienThoai');

        if (check.recordset.length > 0) {
            return res.status(400).json({ message: 'Email hoặc số điện thoại đã tồn tại!' });
        }

        await pool.request()
            .input('HoTen', sql.NVarChar, HoTen.trim())
            .input('SoDienThoai', sql.VarChar, SoDienThoai.trim())
            .input('Email', sql.VarChar, Email.trim())
            .input('MatKhau', sql.VarChar, MatKhau)
            .input('VaiTro', sql.VarChar, VaiTro)
            .query(`
                INSERT INTO NguoiDung (HoTen, SoDienThoai, Email, MatKhau, VaiTro)
                VALUES (@HoTen, @SoDienThoai, @Email, @MatKhau, @VaiTro)
            `);

        res.status(201).json({ message: `Đã tạo tài khoản ${VaiTro} (${HoTen.trim()}) thành công!` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 27. Admin xóa tài khoản (bắt lỗi khóa ngoại nếu đã phát sinh hóa đơn/lịch tập)
app.delete('/api/admin/users/:id', async (req, res) => {
    try {
        const maND = parseInt(req.params.id, 10);
        if (isNaN(maND)) {
            return res.status(400).json({ message: 'Mã người dùng không hợp lệ!' });
        }

        const pool = await getPool();
        await pool.request()
            .input('MaND', sql.Int, maND)
            .query("DELETE FROM NguoiDung WHERE MaND = @MaND AND Email <> 'vanglai@gym.com'");

        res.json({ message: 'Đã xóa tài khoản thành công!' });
    } catch (err) {
        if (err.number === 547) {
            return res.status(400).json({
                message: 'Không thể xóa tài khoản này vì đã có dữ liệu liên kết (thẻ hội viên, hóa đơn hoặc lịch PT)!'
            });
        }
        res.status(500).json({ error: err.message });
    }
});

// ==================== THANH TOÁN VIETQR TỰ ĐỘNG (SEPAY - BIDV) ====================

// 28. Tạo đơn chờ thanh toán & sinh link mã VietQR điền sẵn số tiền + nội dung
app.post('/api/thanhtoan/tao-qr', async (req, res) => {
    try {
        const { MaND_Mua, MaGoi, isWalkIn } = req.body;
        const bankCode = (process.env.SEPAY_BANK_CODE || 'BIDV').trim();
        const bankAccount = (process.env.SEPAY_BANK_ACCOUNT || '').trim();
        const accountName = (process.env.SEPAY_ACCOUNT_NAME || '').trim();

        if (!bankAccount) {
            return res.status(500).json({
                message: 'Chưa cấu hình số tài khoản SEPAY_BANK_ACCOUNT trong biến môi trường!'
            });
        }

        const pool = await getPool();
        let targetMaND = Number(MaND_Mua);
        let targetMaGoi = Number(MaGoi);
        let giaTien = 0;
        let tenGoi = '';

        if (isWalkIn) {
            const guestRes = await pool.request().query(`
                SELECT TOP 1 nd.MaND
                FROM NguoiDung nd
                JOIN TheHoiVien t ON nd.MaND = t.MaND
                WHERE nd.Email = 'vanglai@gym.com'
            `);
            const pkgRes = await pool.request().query(`
                SELECT TOP 1 MaGoi, TenGoi, GiaTien
                FROM DanhMucGoiTap
                WHERE ThoiHanThang = 0
                ORDER BY MaGoi ASC
            `);

            if (guestRes.recordset.length === 0 || pkgRes.recordset.length === 0) {
                return res.status(400).json({ message: 'Chưa cấu hình dữ liệu gói Vé ngày hoặc thẻ Khách vãng lai!' });
            }
            targetMaND = guestRes.recordset[0].MaND;
            targetMaGoi = pkgRes.recordset[0].MaGoi;
            giaTien = Number(pkgRes.recordset[0].GiaTien);
            tenGoi = pkgRes.recordset[0].TenGoi;
        } else {
            if (!targetMaND || !targetMaGoi) {
                return res.status(400).json({ message: 'Thiếu thông tin hội viên hoặc gói tập!' });
            }
            const pkgRes = await pool.request()
                .input('MaGoi', sql.Int, targetMaGoi)
                .query('SELECT MaGoi, TenGoi, GiaTien FROM DanhMucGoiTap WHERE MaGoi = @MaGoi');

            if (pkgRes.recordset.length === 0) {
                return res.status(404).json({ message: 'Không tìm thấy gói tập!' });
            }
            giaTien = Number(pkgRes.recordset[0].GiaTien);
            tenGoi = pkgRes.recordset[0].TenGoi;
        }

        const insertRes = await pool.request()
            .input('MaND_Mua', sql.Int, targetMaND)
            .input('MaGoi', sql.Int, targetMaGoi)
            .input('TongTien', sql.Decimal(18, 0), giaTien)
            .query(`
                INSERT INTO HoaDonDangKy (MaND_Mua, MaGoi, NgayMua, TongTien, PhuongThucThanhToan, TrangThaiThanhToan)
                OUTPUT INSERTED.MaHoaDon
                VALUES (@MaND_Mua, @MaGoi, GETUTCDATE(), @TongTien, N'Chuyển khoản QR', N'Chờ thanh toán')
            `);

        const maHoaDon = insertRes.recordset[0].MaHoaDon;
        const maGiaoDich = `GYM${maHoaDon}`;

        await pool.request()
            .input('MaHoaDon', sql.Int, maHoaDon)
            .input('MaGiaoDich', sql.VarChar, maGiaoDich)
            .query('UPDATE HoaDonDangKy SET MaGiaoDich = @MaGiaoDich WHERE MaHoaDon = @MaHoaDon');

        const qrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(bankAccount)}&bank=${encodeURIComponent(bankCode)}&amount=${giaTien}&des=${encodeURIComponent(maGiaoDich)}&template=compact`;

        res.status(201).json({
            maHoaDon,
            maGiaoDich,
            soTien: giaTien,
            tenGoi,
            bankCode,
            bankAccount,
            accountName,
            qrUrl
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 29. Frontend gọi kiểm tra định kỳ xem hóa đơn đã được Webhook xác nhận chưa
app.get('/api/thanhtoan/trangthai/:maHoaDon', async (req, res) => {
    try {
        const maHoaDon = parseInt(req.params.maHoaDon, 10);
        if (isNaN(maHoaDon)) {
            return res.status(400).json({ message: 'Mã hóa đơn không hợp lệ!' });
        }

        const pool = await getPool();
        const result = await pool.request()
            .input('MaHoaDon', sql.Int, maHoaDon)
            .query('SELECT MaHoaDon, MaGiaoDich, TongTien, TrangThaiThanhToan FROM HoaDonDangKy WHERE MaHoaDon = @MaHoaDon');

        if (result.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy hóa đơn!' });
        }

        const hd = result.recordset[0];
        res.json({
            paid: hd.TrangThaiThanhToan === 'Đã thanh toán',
            status: hd.TrangThaiThanhToan,
            maGiaoDich: hd.MaGiaoDich
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 30. WEBHOOK SEPAY: Tự động nhận biến động số dư BIDV -> chốt hóa đơn -> gia hạn thẻ / check-in
app.post('/api/sepay/webhook', async (req, res) => {
    try {
        const expectedKey = (process.env.SEPAY_API_KEY || '').trim();
        if (expectedKey) {
            const authHeader = String(req.headers['authorization'] || '');
            const providedKey = authHeader.replace(/^Apikey\s+/i, '').trim();
            if (providedKey !== expectedKey) {
                return res.status(401).json({ success: false, message: 'Sai API Key SePay!' });
            }
        }

        const { transferType, transferAmount, content, description } = req.body;

        if (transferType && transferType !== 'in') {
            return res.status(200).json({ success: true, message: 'Bỏ qua giao dịch tiền ra' });
        }

        const rawContent = `${content || ''} ${description || ''}`;
        const match = rawContent.match(/GYM(\d+)/i);
        if (!match) {
            return res.status(200).json({ success: true, message: 'Không tìm thấy mã đơn GYM trong nội dung' });
        }

        const maHoaDon = parseInt(match[1], 10);
        const amountReceived = Number(transferAmount || 0);
        const pool = await getPool();

        const invRes = await pool.request()
            .input('MaHoaDon', sql.Int, maHoaDon)
            .query(`
                SELECT hd.MaHoaDon, hd.MaND_Mua, hd.TongTien, hd.TrangThaiThanhToan,
                       gt.ThoiHanThang, nd.Email
                FROM HoaDonDangKy hd
                JOIN DanhMucGoiTap gt ON hd.MaGoi = gt.MaGoi
                JOIN NguoiDung nd ON hd.MaND_Mua = nd.MaND
                WHERE hd.MaHoaDon = @MaHoaDon
            `);

        if (invRes.recordset.length === 0) {
            return res.status(200).json({ success: true, message: 'Không tìm thấy hóa đơn tương ứng' });
        }

        const inv = invRes.recordset[0];
        if (inv.TrangThaiThanhToan === 'Đã thanh toán') {
            return res.status(200).json({ success: true, message: 'Hóa đơn đã được xác nhận trước đó' });
        }

        if (amountReceived < Number(inv.TongTien)) {
            return res.status(200).json({ success: true, message: 'Số tiền chuyển chưa đủ giá trị hóa đơn' });
        }

        const updateInv = await pool.request()
            .input('MaHoaDon', sql.Int, maHoaDon)
            .query(`
                UPDATE HoaDonDangKy
                SET TrangThaiThanhToan = N'Đã thanh toán'
                WHERE MaHoaDon = @MaHoaDon AND TrangThaiThanhToan = N'Chờ thanh toán'
            `);

        if (updateInv.rowsAffected[0] === 0) {
            return res.status(200).json({ success: true, message: 'Đã xử lý bởi lượt gọi khác' });
        }

        if (inv.Email === 'vanglai@gym.com' || Number(inv.ThoiHanThang) === 0) {
            const guestCard = await pool.request()
                .input('MaND', sql.Int, inv.MaND_Mua)
                .query('SELECT TOP 1 MaThe FROM TheHoiVien WHERE MaND = @MaND');

            if (guestCard.recordset.length > 0) {
                await pool.request()
                    .input('MaThe', sql.Int, guestCard.recordset[0].MaThe)
                    .query('INSERT INTO LichSuCheckIn (MaThe, ThoiGianVao) VALUES (@MaThe, GETUTCDATE())');
            }
        } else {
            const cardRes = await pool.request()
                .input('MaND', sql.Int, inv.MaND_Mua)
                .query('SELECT TOP 1 MaThe FROM TheHoiVien WHERE MaND = @MaND');

            if (cardRes.recordset.length > 0) {
                const maThe = cardRes.recordset[0].MaThe;
                await pool.request()
                    .input('MaThe', sql.Int, maThe)
                    .input('ThoiHanThang', sql.Int, inv.ThoiHanThang)
                    .query(`
                        UPDATE TheHoiVien
                        SET NgayKichHoat = CASE
                                WHEN NgayHetHan < ${VN_TODAY} THEN ${VN_TODAY}
                                ELSE NgayKichHoat
                            END,
                            NgayHetHan = CASE
                                WHEN NgayHetHan >= ${VN_TODAY} THEN DATEADD(MONTH, @ThoiHanThang, NgayHetHan)
                                ELSE DATEADD(MONTH, @ThoiHanThang, ${VN_TODAY})
                            END,
                            TrangThai = N'Còn hạn'
                        WHERE MaThe = @MaThe
                    `);
            } else {
                await pool.request()
                    .input('MaND', sql.Int, inv.MaND_Mua)
                    .input('ThoiHanThang', sql.Int, inv.ThoiHanThang)
                    .query(`
                        INSERT INTO TheHoiVien (MaND, NgayKichHoat, NgayHetHan, TrangThai)
                        VALUES (@MaND, ${VN_TODAY}, DATEADD(MONTH, @ThoiHanThang, ${VN_TODAY}), N'Còn hạn')
                    `);
            }
        }

        res.status(200).json({ success: true, message: `Đã xác nhận thanh toán thành công cho đơn GYM${maHoaDon}!` });
    } catch (err) {
        console.error('Lỗi Webhook SePay:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

const PORT = process.env.PORT || 5000;
app.get('/', (req, res) => {
    res.json({ status: 'OK', message: 'Gym Atony API is running!' });
});
app.listen(PORT, () => {
    console.log(`Server đang chạy tại http://localhost:${PORT}`);
});