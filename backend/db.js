const sql = require('mssql');
require('dotenv').config();

const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_DATABASE,
    connectionTimeout: 30000,
    requestTimeout: 30000,
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

let poolPromise = null;

async function getPool() {
    if (poolPromise) {
        try {
            const existingPool = await poolPromise;
            if (existingPool.connected) return existingPool;
        } catch {
            poolPromise = null;
        }
    }

    poolPromise = new sql.ConnectionPool(config)
        .connect()
        .then((pool) => {
            console.log('Đã kết nối SQL Server thành công!');
            pool.on('error', (err) => {
                console.error('Lỗi kết nối SQL Server:', err.message);
                poolPromise = null;
            });
            return pool;
        })
        .catch((err) => {
            console.error('Không thể kết nối SQL Server:', err.message);
            poolPromise = null;
            throw err;
        });

    return poolPromise;
}

// Kết nối thử ngay khi khởi động (nếu Somee phản hồi chậm sẽ tự thử lại khi có request, không sập server)
getPool().catch(() => {});

module.exports = { sql, getPool };