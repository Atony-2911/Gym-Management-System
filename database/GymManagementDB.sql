-- 1. Tạo Database
CREATE DATABASE GymManagementDB;
GO

USE GymManagementDB;
GO

-- 2. Bảng NguoiDung (User)
CREATE TABLE NguoiDung (
    MaND INT IDENTITY(1,1) PRIMARY KEY,
    HoTen NVARCHAR(100) NOT NULL,
    SoDienThoai VARCHAR(15) UNIQUE NOT NULL,
    Email VARCHAR(100) UNIQUE NOT NULL,
    MatKhau VARCHAR(255) NOT NULL,
    VaiTro NVARCHAR(20) NOT NULL CHECK (VaiTro IN ('Admin', 'LeTan', 'PT', 'HoiVien')),
    NgayTao DATETIME DEFAULT GETDATE()
);

-- 3. Bảng TheHoiVien (MembershipCard)
CREATE TABLE TheHoiVien (
    MaThe INT IDENTITY(1,1) PRIMARY KEY,
    MaND INT NOT NULL,
    NgayKichHoat DATE NOT NULL,
    NgayHetHan DATE NOT NULL,
    TrangThai NVARCHAR(20) DEFAULT N'Còn hạn',
    FOREIGN KEY (MaND) REFERENCES NguoiDung(MaND)
);

-- 4. Bảng DanhMucGoiTap (WorkoutPackage)
CREATE TABLE DanhMucGoiTap (
    MaGoi INT IDENTITY(1,1) PRIMARY KEY,
    TenGoi NVARCHAR(100) NOT NULL,
    MoTa NVARCHAR(255),
    GiaTien DECIMAL(18, 0) NOT NULL,
    ThoiHanThang INT NOT NULL
);

-- 5. Bảng HoaDonDangKy (SubscriptionInvoice)
CREATE TABLE HoaDonDangKy (
    MaHoaDon INT IDENTITY(1,1) PRIMARY KEY,
    MaND_Mua INT NOT NULL,
    MaGoi INT NOT NULL,
    NgayMua DATETIME DEFAULT GETDATE(),
    TongTien DECIMAL(18, 0) NOT NULL,
    PhuongThucThanhToan NVARCHAR(50) DEFAULT N'Tiền mặt',
    FOREIGN KEY (MaND_Mua) REFERENCES NguoiDung(MaND),
    FOREIGN KEY (MaGoi) REFERENCES DanhMucGoiTap(MaGoi)
);

-- 6. Bảng PhienLichTapPT (PT_Session)
CREATE TABLE PhienLichTapPT (
    MaCaTap INT IDENTITY(1,1) PRIMARY KEY,
    MaND_PT INT NOT NULL,
    NgayTap DATE NOT NULL,
    GioBatDau TIME NOT NULL,
    GioKetThuc TIME NOT NULL,
    TrangThai NVARCHAR(20) DEFAULT N'Trống',
    FOREIGN KEY (MaND_PT) REFERENCES NguoiDung(MaND)
);

-- 7. Bảng DatLichPT (Booking)
CREATE TABLE DatLichPT (
    MaDatLich INT IDENTITY(1,1) PRIMARY KEY,
    MaCaTap INT NOT NULL,
    MaND_HoiVien INT NOT NULL,
    NgayDat DATETIME DEFAULT GETDATE(),
    TrangThaiBooking NVARCHAR(30) DEFAULT N'Chờ tập',
    FOREIGN KEY (MaCaTap) REFERENCES PhienLichTapPT(MaCaTap),
    FOREIGN KEY (MaND_HoiVien) REFERENCES NguoiDung(MaND)
);

-- 8. Bảng LichSuCheckIn (CheckInHistory)
CREATE TABLE LichSuCheckIn (
    MaCheckIn INT IDENTITY(1,1) PRIMARY KEY,
    MaThe INT NOT NULL,
    ThoiGianVao DATETIME DEFAULT GETDATE(),
    ThoiGianRa DATETIME NULL,
    FOREIGN KEY (MaThe) REFERENCES TheHoiVien(MaThe)
);
GO

-- 9. Thêm dữ liệu mẫu cho bảng DanhMucGoiTap
INSERT INTO DanhMucGoiTap (TenGoi, MoTa, GiaTien, ThoiHanThang)
VALUES 
    (N'Gói Basic 1 Tháng', N'Tập tự do full thiết bị, không bao gồm PT', 500000, 1),
    (N'Gói Standard 3 Tháng', N'Tập tự do, tặng 2 buổi hướng dẫn với PT', 1350000, 3),
    (N'Gói VIP 1 Năm', N'Full quyền lợi, xông hơi, tặng 10 buổi PT', 4800000, 12);
GO

-- 10. Thêm dữ liệu mẫu bảng NguoiDung (6 tài khoản đủ 4 vai trò)
INSERT INTO NguoiDung (HoTen, SoDienThoai, Email, MatKhau, VaiTro)
VALUES
    (N'Quản Trị Viên', '0901111111', 'admin@gym.com', '123456', 'Admin'),
    (N'Nguyễn Thị Lễ Tân', '0902222222', 'letan@gym.com', '123456', 'LeTan'),
    (N'Nguyễn Quốc Bảo', '0903333333', 'pt.bao@gym.com', '123456', 'PT'),
    (N'Lê Thị Lan', '0904444444', 'pt.lan@gym.com', '123456', 'PT'),
    (N'Phạm Minh An', '0905555555', 'hv.an@gym.com', '123456', 'HoiVien'),
    (N'Hoàng Gia Bình', '0906666666', 'hv.binh@gym.com', '123456', 'HoiVien');
GO

-- 11. Thêm dữ liệu mẫu bảng TheHoiVien (1 thẻ còn hạn, 1 thẻ hết hạn)
INSERT INTO TheHoiVien (MaND, NgayKichHoat, NgayHetHan, TrangThai)
VALUES
    (5, '2026-12-01', '2027-03-01', N'Còn hạn'),
    (6, '2026-10-01', '2026-11-01', N'Hết hạn');
GO

-- 12. Thêm dữ liệu mẫu bảng HoaDonDangKy
INSERT INTO HoaDonDangKy (MaND_Mua, MaGoi, TongTien, PhuongThucThanhToan)
VALUES
    (5, 2, 1350000, N'Tiền mặt'),
    (6, 1, 500000, N'Chuyển khoản');
GO

-- 13. Thêm dữ liệu mẫu bảng PhienLichTapPT
INSERT INTO PhienLichTapPT (MaND_PT, NgayTap, GioBatDau, GioKetThuc, TrangThai)
VALUES
    (3, '2026-12-15', '08:00:00', '09:00:00', N'Đã đặt'),
    (3, '2026-12-15', '09:30:00', '10:30:00', N'Trống'),
    (4, '2026-12-16', '17:00:00', '18:00:00', N'Trống'),
    (4, '2026-12-16', '18:30:00', '19:30:00', N'Trống');
GO

-- 14. Thêm dữ liệu mẫu bảng DatLichPT (Minh họa quan hệ 1-N với MaCaTap = 1)
INSERT INTO DatLichPT (MaCaTap, MaND_HoiVien, TrangThaiBooking)
VALUES
    (1, 6, N'Đã hủy'),
    (1, 5, N'Chờ tập');
GO

-- 15. Thêm dữ liệu mẫu bảng LichSuCheckIn
INSERT INTO LichSuCheckIn (MaThe, ThoiGianVao, ThoiGianRa)
VALUES
    (1, '2026-12-11 08:00:00', '2026-12-11 09:30:00'),
    (1, GETDATE(), NULL);
GO