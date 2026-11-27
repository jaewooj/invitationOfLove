require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const { createInvitationTables, createInvitationRouter, createInvitationHtmlHandler, mediaDirectory } = require('./invitations');
const { createAuthTables, sessionMiddleware, createAuthRouter, createAdminRouter } = require('./auth');
require("dotenv").config();

console.log('DB 환경 변수:', {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
});

const app = express();
app.set('trust proxy', 'loopback');
const PORT = Number(process.env.PORT || 4040);
const HOST = process.env.HOST || '127.0.0.1';

// CORS 설정
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map(origin => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(cors({
  credentials: true,
  origin: function (origin, callback) {
    const isLocalDevelopment = process.env.NODE_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
    // Apache proxies same-origin requests; they do not need CORS headers.
    callback(null, !origin || allowedOrigins.includes(origin) || isLocalDevelopment);
  },
  methods: ['GET', 'POST', 'PUT'],
}));

app.use(express.json({ limit: '25mb' }));
app.use('/api/media', express.static(mediaDirectory, { maxAge: '30d', immutable: true, setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff') }));
app.use((error, req, res, next) => {
  if (error.type === 'entity.too.large') return res.status(413).json({ error: '사진 용량이 너무 커요. 사진 수를 줄인 뒤 다시 시도해주세요.' });
  if (error instanceof SyntaxError && error.status === 400) return res.status(400).json({ error: '입력 내용을 확인해주세요.' });
  next(error);
});

// Initialize the database before opening the application connection pool.
const databaseName = process.env.DB_NAME || 'invitation';
const connectionConfig = {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
};
let pool;

async function initializeDatabase() {
  const connection = mysql.createConnection(connectionConfig).promise();
  try {
    await connection.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4', [databaseName]);
    await connection.query('USE ??', [databaseName]);
    await createAuthTables(connection);
    await connection.query(`
      CREATE TABLE IF NOT EXISTS guestbook (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await createInvitationTables(connection);
  } finally {
    await connection.end();
  }

  pool = mysql.createPool({
    ...connectionConfig,
    database: databaseName,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
  app.use('/api', sessionMiddleware(pool.promise()));
  app.use('/api/auth', createAuthRouter(pool.promise()));
  app.use('/api/admin', createAdminRouter(pool.promise()));
  app.use('/api/invitations', createInvitationRouter(pool.promise()));
  app.get('/i/:slug', createInvitationHtmlHandler(pool.promise()));
  console.log('Database and guestbook table ready:', databaseName);
}

// 방명록 글 저장 API (POST)
app.post('/api/guestbook', (req, res) => {
  const { name, message } = req.body || {};

  // 이름과 메시지가 없으면 오류 응답
  if (typeof name !== 'string' || typeof message !== 'string' || !name.trim() || !message.trim()) {
    return res.status(400).json({ error: '이름과 메시지를 모두 입력해야 합니다.' });
  }

  if (name.trim().length > 100 || message.trim().length > 1000) {
    return res.status(400).json({ error: '이름은 100자, 메시지는 1,000자 이내로 입력해주세요.' });
  }

  // 방명록 글을 데이터베이스에 저장
  const query = 'INSERT INTO guestbook (name, message) VALUES (?, ?)';
  pool.query(query, [name.trim(), message.trim()], (err, result) => {
    if (err) {
      console.error('방명록 저장 실패:', err);
      return res.status(500).json({ error: '데이터베이스 오류' });
    }
    console.log('방명록 저장 성공:', result);
    res.status(200).json({ message: '방명록이 저장되었습니다.' });
  });
});

// 방명록 목록 조회 API (GET)
app.get('/api/guestbook', (req, res) => {
  const query = 'SELECT * FROM guestbook ORDER BY created_at DESC';
  pool.query(query, (err, result) => {
    if (err) {
      console.error('방명록 조회 실패:', err);
      return res.status(500).json({ error: '데이터베이스 오류' });
    }
    console.log('방명록 조회 성공:', result);
    res.status(200).json(result);  // 방명록 데이터를 반환
  });
});

// Start accepting requests only after database initialization succeeds.
initializeDatabase()
  .then(() => {
    app.listen(PORT, HOST, () => {
      console.log(`Server listening on http://${HOST}:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;
  });
