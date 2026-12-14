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

const PORT = process.env.PORT || 5000;
app.get('/', (req, res) => {
  res.json({ status: 'OK', message: 'Gym Atony API is running!' });
});
app.listen(PORT, () => {
    console.log(`Server đang chạy tại http://localhost:${PORT}`);
});