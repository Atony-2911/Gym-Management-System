const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { sql, poolPromise } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// 1. READ & SEARCH: Lấy danh sách gói tập (lọc theo tên gói nếu có keyword)
app.get('/api/goitap', async (req, res) => {
    try {
        const keyword = (req.query.keyword || '').trim();
        const pool = await poolPromise;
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

// 2. CREATE: Thêm gói tập mới
app.post('/api/goitap', async (req, res) => {
    try {
        const { TenGoi, MoTa, GiaTien, ThoiHanThang } = req.body;
        const pool = await poolPromise;
        await pool.request()
            .input('TenGoi', sql.NVarChar, TenGoi)
            .input('MoTa', sql.NVarChar, MoTa)
            .input('GiaTien', sql.Decimal(18, 0), GiaTien)
            .input('ThoiHanThang', sql.Int, ThoiHanThang)
            .query('INSERT INTO DanhMucGoiTap (TenGoi, MoTa, GiaTien, ThoiHanThang) VALUES (@TenGoi, @MoTa, @GiaTien, @ThoiHanThang)');
        res.status(201).json({ message: 'Thêm gói tập thành công' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. UPDATE: Sửa thông tin gói tập theo MaGoi
app.put('/api/goitap/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { TenGoi, MoTa, GiaTien, ThoiHanThang } = req.body;
        const pool = await poolPromise;
        await pool.request()
            .input('MaGoi', sql.Int, id)
            .input('TenGoi', sql.NVarChar, TenGoi)
            .input('MoTa', sql.NVarChar, MoTa)
            .input('GiaTien', sql.Decimal(18, 0), GiaTien)
            .input('ThoiHanThang', sql.Int, ThoiHanThang)
            .query('UPDATE DanhMucGoiTap SET TenGoi = @TenGoi, MoTa = @MoTa, GiaTien = @GiaTien, ThoiHanThang = @ThoiHanThang WHERE MaGoi = @MaGoi');
        res.json({ message: 'Cập nhật gói tập thành công' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. DELETE: Xóa gói tập theo MaGoi
app.delete('/api/goitap/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const pool = await poolPromise;
        await pool.request()
            .input('MaGoi', sql.Int, id)
            .query('DELETE FROM DanhMucGoiTap WHERE MaGoi = @MaGoi');
        res.json({ message: 'Xóa gói tập thành công' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. ĐĂNG KÝ tài khoản Hội viên mới
app.post('/api/auth/register', async (req, res) => {
    try {
        const { HoTen, SoDienThoai, Email, MatKhau } = req.body;
        const pool = await poolPromise;

        // Kiểm tra trùng Email hoặc SĐT trước khi thêm
        const check = await pool.request()
            .input('Email', sql.VarChar, Email)
            .input('SoDienThoai', sql.VarChar, SoDienThoai)
            .query('SELECT MaND FROM NguoiDung WHERE Email = @Email OR SoDienThoai = @SoDienThoai');

        if (check.recordset.length > 0) {
            return res.status(400).json({ message: 'Email hoặc số điện thoại đã tồn tại!' });
        }

        await pool.request()
            .input('HoTen', sql.NVarChar, HoTen)
            .input('SoDienThoai', sql.VarChar, SoDienThoai)
            .input('Email', sql.VarChar, Email)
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
        const pool = await poolPromise;

        const result = await pool.request()
            .input('Email', sql.VarChar, Email)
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

// 7. Lấy danh sách tài khoản Hội viên (để chọn khi lập hóa đơn)
app.get('/api/letan/hoivien', async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT MaND, HoTen, SoDienThoai, Email
            FROM NguoiDung
            WHERE VaiTro = 'HoiVien'
            ORDER BY MaND DESC
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 8. TÌM KIẾM THẺ HỘI VIÊN (theo Mã thẻ, Họ tên hoặc SĐT)
app.get('/api/letan/the', async (req, res) => {
    try {
        const keyword = (req.query.keyword || '').trim();
        const pool = await poolPromise;
        const request = pool.request();

        let query = `
            SELECT t.MaThe, t.MaND, nd.HoTen, nd.SoDienThoai,
                   t.NgayKichHoat, t.NgayHetHan,
                   CASE
                       WHEN t.NgayHetHan < CAST(GETDATE() AS DATE) THEN N'Hết hạn'
                       ELSE N'Còn hạn'
                   END AS TrangThaiThucTe
            FROM TheHoiVien t
            JOIN NguoiDung nd ON t.MaND = nd.MaND
        `;

        if (keyword !== '') {
            request.input('keyword', sql.NVarChar, `%${keyword}%`);
            query += `
                WHERE CAST(t.MaThe AS NVARCHAR) LIKE @keyword
                   OR nd.HoTen LIKE @keyword
                   OR nd.SoDienThoai LIKE @keyword
            `;
        }

        query += ' ORDER BY t.MaThe DESC';
        const result = await request.query(query);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 9. LẬP HÓA ĐƠN & CẤP MỚI / CỘNG DỒN HẠN THẺ HỘI VIÊN
app.post('/api/letan/hoadon', async (req, res) => {
    try {
        const { MaND_Mua, MaGoi, PhuongThucThanhToan } = req.body;
        const pool = await poolPromise;

        // Lấy thông tin giá tiền và số tháng của gói tập
        const pkgRes = await pool.request()
            .input('MaGoi', sql.Int, MaGoi)
            .query('SELECT GiaTien, ThoiHanThang, TenGoi FROM DanhMucGoiTap WHERE MaGoi = @MaGoi');

        if (pkgRes.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy gói tập!' });
        }
        const { GiaTien, ThoiHanThang } = pkgRes.recordset[0];

        // 1) Lưu hóa đơn mới vào bảng HoaDonDangKy
        await pool.request()
            .input('MaND_Mua', sql.Int, MaND_Mua)
            .input('MaGoi', sql.Int, MaGoi)
            .input('TongTien', sql.Decimal(18, 0), GiaTien)
            .input('PhuongThucThanhToan', sql.NVarChar, PhuongThucThanhToan || 'Tiền mặt')
            .query(`
                INSERT INTO HoaDonDangKy (MaND_Mua, MaGoi, TongTien, PhuongThucThanhToan)
                VALUES (@MaND_Mua, @MaGoi, @TongTien, @PhuongThucThanhToan)
            `);

        // 2) Kiểm tra hội viên đã có thẻ chưa để cấp mới hoặc cộng dồn ngày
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
                            WHEN NgayHetHan < CAST(GETDATE() AS DATE) THEN CAST(GETDATE() AS DATE)
                            ELSE NgayKichHoat
                        END,
                        NgayHetHan = CASE
                            WHEN NgayHetHan >= CAST(GETDATE() AS DATE) THEN DATEADD(MONTH, @ThoiHanThang, NgayHetHan)
                            ELSE DATEADD(MONTH, @ThoiHanThang, CAST(GETDATE() AS DATE))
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
                    VALUES (@MaND, CAST(GETDATE() AS DATE), DATEADD(MONTH, @ThoiHanThang, CAST(GETDATE() AS DATE)), N'Còn hạn')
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

        const pool = await poolPromise;

        // 1) Kiểm tra thẻ có tồn tại và còn hạn hay không
        const cardRes = await pool.request()
            .input('MaThe', sql.Int, maTheInt)
            .query(`
                SELECT t.MaThe, t.NgayHetHan, t.TrangThai, nd.HoTen,
                       CASE WHEN t.NgayHetHan < CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END AS DaHetHan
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

        // 2) Kiểm tra khách có đang ở trong phòng tập (ThoiGianRa IS NULL) không
        const activeRes = await pool.request()
            .input('MaThe', sql.Int, maTheInt)
            .query(`
                SELECT TOP 1 MaCheckIn
                FROM LichSuCheckIn
                WHERE MaThe = @MaThe AND ThoiGianRa IS NULL
                ORDER BY MaCheckIn DESC
            `);

        if (activeRes.recordset.length > 0) {
            // Đang ở trong phòng -> Thực hiện CHECK-OUT
            const maCheckIn = activeRes.recordset[0].MaCheckIn;
            await pool.request()
                .input('MaCheckIn', sql.Int, maCheckIn)
                .query('UPDATE LichSuCheckIn SET ThoiGianRa = GETUTCDATE() WHERE MaCheckIn = @MaCheckIn');

            return res.json({
                action: 'checkout',
                message: `CHECK-OUT thành công cho ${card.HoTen} (Thẻ #${maTheInt}). Hẹn gặp lại!`
            });
        } else {
            // Chưa vào -> Thực hiện CHECK-IN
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

// 11. Lấy lịch sử Check-in / Check-out gần nhất
app.get('/api/letan/checkin-history', async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT TOP 20 ls.MaCheckIn, ls.MaThe, nd.HoTen, ls.ThoiGianVao, ls.ThoiGianRa
            FROM LichSuCheckIn ls
            JOIN TheHoiVien t ON ls.MaThe = t.MaThe
            JOIN NguoiDung nd ON t.MaND = nd.MaND
            ORDER BY ls.MaCheckIn DESC
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== NGHIỆP VỤ HỘI VIÊN ====================

// 12. Lấy thông tin tổng quan của Hội viên (Thẻ Online + Lịch sử Hóa đơn + Lịch sử Check-in)
app.get('/api/hoivien/tongquan/:maND', async (req, res) => {
    try {
        const maND = parseInt(req.params.maND, 10);
        if (isNaN(maND)) {
            return res.status(400).json({ message: 'Mã người dùng không hợp lệ!' });
        }

        const pool = await poolPromise;

        // 1) Lấy thông tin thẻ hội viên mới nhất của tài khoản này
        const cardRes = await pool.request()
            .input('MaND', sql.Int, maND)
            .query(`
                SELECT TOP 1 MaThe, NgayKichHoat, NgayHetHan,
                       CASE
                           WHEN NgayHetHan < CAST(GETDATE() AS DATE) THEN N'Hết hạn'
                           ELSE N'Còn hạn'
                       END AS TrangThaiThucTe,
                       DATEDIFF(DAY, CAST(GETDATE() AS DATE), NgayHetHan) AS SoNgayConLai
                FROM TheHoiVien
                WHERE MaND = @MaND
                ORDER BY MaThe DESC
            `);

        // 2) Lấy lịch sử hóa đơn đã mua (kết nối với DanhMucGoiTap để hiện tên gói)
        const invoiceRes = await pool.request()
            .input('MaND', sql.Int, maND)
            .query(`
                SELECT hd.MaHoaDon, gt.TenGoi, gt.ThoiHanThang,
                       hd.NgayMua, hd.TongTien, hd.PhuongThucThanhToan
                FROM HoaDonDangKy hd
                JOIN DanhMucGoiTap gt ON hd.MaGoi = gt.MaGoi
                WHERE hd.MaND_Mua = @MaND
                ORDER BY hd.MaHoaDon DESC
            `);

        // 3) Lấy lịch sử Check-in / Check-out của hội viên này
        const checkinRes = await pool.request()
            .input('MaND', sql.Int, maND)
            .query(`
                SELECT TOP 20 ls.MaCheckIn, ls.MaThe, ls.ThoiGianVao, ls.ThoiGianRa
                FROM LichSuCheckIn ls
                JOIN TheHoiVien t ON ls.MaThe = t.MaThe
                WHERE t.MaND = @MaND
                ORDER BY ls.MaCheckIn DESC
            `);

        res.json({
            card: cardRes.recordset[0] || null,
            invoices: invoiceRes.recordset,
            checkins: checkinRes.recordset
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==================== NGHIỆP VỤ ĐẶT LỊCH PT ====================

// 13. PT xem danh sách ca dạy của mình (kèm tên hội viên nếu đã có người đặt)
app.get('/api/pt/calam/:maPT', async (req, res) => {
    try {
        const maPT = parseInt(req.params.maPT, 10);
        if (isNaN(maPT)) {
            return res.status(400).json({ message: 'Mã PT không hợp lệ!' });
        }

        const pool = await poolPromise;
        const result = await pool.request()
            .input('MaND_PT', sql.Int, maPT)
            .query(`
                SELECT p.MaCaTap,
                       CONVERT(VARCHAR(10), p.NgayTap, 23) AS NgayTap,
                       CONVERT(VARCHAR(5), p.GioBatDau, 108) AS GioBatDau,
                       CONVERT(VARCHAR(5), p.GioKetThuc, 108) AS GioKetThuc,
                       p.TrangThai,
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

        // Kiểm tra định dạng giờ HH:mm và tự cộng 60 phút cho giờ kết thúc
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

        const pool = await poolPromise;

        // 1) Chặn tạo ca trong quá khứ (so theo giờ Việt Nam UTC+7)
        const timeCheck = await pool.request()
            .input('NgayTap', sql.Date, NgayTap)
            .input('GioBatDau', sql.VarChar, gioBatDauSql)
            .query(`
                SELECT DATEDIFF(
                    MINUTE,
                    DATEADD(HOUR, 7, GETUTCDATE()),
                    DATEADD(MINUTE, DATEDIFF(MINUTE, '00:00:00', CAST(@GioBatDau AS TIME)), CAST(@NgayTap AS DATETIME))
                ) AS SoPhutConLai
            `);

        if (timeCheck.recordset[0].SoPhutConLai <= 0) {
            return res.status(400).json({ message: 'Không thể tạo ca tập trong quá khứ!' });
        }

        // 2) Chặn trùng khung giờ của cùng 1 PT trong ngày đó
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

        // 3) Thêm ca tập mới vào bảng PhienLichTapPT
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
        const pool = await poolPromise;

        const checkRes = await pool.request()
            .input('MaCaTap', sql.Int, maCaTap)
            .query('SELECT TrangThai FROM PhienLichTapPT WHERE MaCaTap = @MaCaTap');

        if (checkRes.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy ca tập!' });
        }
        if (checkRes.recordset[0].TrangThai !== 'Trống') {
            return res.status(400).json({ message: 'Không thể xóa ca đã có hội viên đặt!' });
        }

        // Xóa lịch sử booking đã hủy (nếu có) trước để không vướng khóa ngoại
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
        const pool = await poolPromise;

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

// 17. HỘI VIÊN TÌM KIẾM LỊCH PT TRỐNG (lọc theo Tên PT và/hoặc Ngày tập)
app.get('/api/datlich/trong', async (req, res) => {
    try {
        const keyword = (req.query.keyword || '').trim();
        const ngayTap = (req.query.ngayTap || '').trim();
        const pool = await poolPromise;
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
              AND DATEADD(MINUTE, DATEDIFF(MINUTE, '00:00:00', p.GioBatDau), CAST(p.NgayTap AS DATETIME)) > DATEADD(HOUR, 7, GETUTCDATE())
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

// 18. HỘI VIÊN ĐẶT LỊCH PT (kiểm tra thẻ còn hạn + ca còn trống + không trùng giờ)
app.post('/api/datlich', async (req, res) => {
    try {
        const { MaCaTap, MaND_HoiVien } = req.body;
        const pool = await poolPromise;

        // 1) Kiểm tra hội viên có thẻ còn hạn hay không
        const cardRes = await pool.request()
            .input('MaND', sql.Int, MaND_HoiVien)
            .query(`
                SELECT TOP 1 MaThe
                FROM TheHoiVien
                WHERE MaND = @MaND
                  AND NgayHetHan >= CAST(DATEADD(HOUR, 7, GETUTCDATE()) AS DATE)
                  AND TrangThai <> N'Hết hạn'
            `);

        if (cardRes.recordset.length === 0) {
            return res.status(400).json({
                message: 'Bạn cần có thẻ hội viên còn hạn mới được đặt lịch PT! Vui lòng liên hệ Quầy Lễ tân.'
            });
        }

        // 2) Lấy thông tin ca tập và kiểm tra chưa qua giờ
        const slotRes = await pool.request()
            .input('MaCaTap', sql.Int, MaCaTap)
            .query(`
                SELECT MaCaTap, NgayTap, GioBatDau, GioKetThuc, TrangThai,
                       DATEDIFF(
                           MINUTE,
                           DATEADD(HOUR, 7, GETUTCDATE()),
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

        // 3) Chặn hội viên đặt trùng khung giờ với lịch khác đang Chờ tập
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

        // 4) Cập nhật ca tập sang Đã đặt (chống đặt trùng đồng thời)
        const updateSlot = await pool.request()
            .input('MaCaTap', sql.Int, MaCaTap)
            .query("UPDATE PhienLichTapPT SET TrangThai = N'Đã đặt' WHERE MaCaTap = @MaCaTap AND TrangThai = N'Trống'");

        if (updateSlot.rowsAffected[0] === 0) {
            return res.status(409).json({ message: 'Ca tập này vừa có người khác đặt!' });
        }

        // 5) Tạo phiếu đặt lịch mới trong bảng DatLichPT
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

// 19. Lấy danh sách lịch PT đã đặt của Hội viên
app.get('/api/datlich/hoivien/:maND', async (req, res) => {
    try {
        const maND = parseInt(req.params.maND, 10);
        const pool = await poolPromise;
        const result = await pool.request()
            .input('MaND_HoiVien', sql.Int, maND)
            .query(`
                SELECT d.MaDatLich, d.MaCaTap, d.NgayDat, d.TrangThaiBooking,
                       pt.HoTen AS TenPT, pt.SoDienThoai AS SdtPT,
                       CONVERT(VARCHAR(10), p.NgayTap, 23) AS NgayTap,
                       CONVERT(VARCHAR(5), p.GioBatDau, 108) AS GioBatDau,
                       CONVERT(VARCHAR(5), p.GioKetThuc, 108) AS GioKetThuc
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

// 20. HỘI VIÊN HỦY LỊCH PT (chỉ cho hủy trước giờ tập tối thiểu 2 tiếng = 120 phút)
app.put('/api/datlich/huy/:maDatLich', async (req, res) => {
    try {
        const maDatLich = parseInt(req.params.maDatLich, 10);
        const { MaND_HoiVien } = req.body;
        const pool = await poolPromise;

        const bookingRes = await pool.request()
            .input('MaDatLich', sql.Int, maDatLich)
            .query(`
                SELECT d.MaDatLich, d.MaCaTap, d.MaND_HoiVien, d.TrangThaiBooking,
                       DATEDIFF(
                           MINUTE,
                           DATEADD(HOUR, 7, GETUTCDATE()),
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
        if (booking.SoPhutConLai < 120) {
            return res.status(400).json({
                message: 'Không thể hủy! Quy định chỉ cho phép hủy lịch trước giờ tập tối thiểu 2 tiếng.'
            });
        }

        // Cập nhật booking sang Đã hủy và nhả ca tập về Trống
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

const PORT = process.env.PORT || 5000;
app.get('/', (req, res) => {
  res.json({ status: 'OK', message: 'Gym Atony API is running!' });
});
app.listen(PORT, () => {
    console.log(`Server đang chạy tại http://localhost:${PORT}`);
});