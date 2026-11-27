const express = require('express');
const crypto = require('crypto');
const { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);
const cookieName = 'iol_session';
const lifetime = 7 * 24 * 60 * 60 * 1000;
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const publicUser = row => ({ id: row.id, username: row.username, role: row.role });
const error = (message, status = 400) => Object.assign(new Error(message), { status });
const route = action => (req, res) => Promise.resolve(action(req, res)).catch(err => {
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: '이미 사용 중인 아이디입니다.' });
  if (!err.status) console.error('Account request failed:', err.code || err.message);
  res.status(err.status || 500).json({ error: err.status ? err.message : '요청을 처리하지 못했어요. 잠시 후 다시 시도해주세요.' });
});

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${key.toString('hex')}`;
}
async function verifyPassword(password, encoded) {
  const [, salt, stored] = encoded.split('$');
  if (!/^[a-f0-9]{32}$/.test(salt || '') || !/^[a-f0-9]{128}$/.test(stored || '')) return false;
  const key = await scrypt(password, salt, 64);
  return crypto.timingSafeEqual(key, Buffer.from(stored, 'hex'));
}
function sessionToken(req) {
  const value = req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
  return /^[a-f0-9]{64}$/.test(value || '') ? value : null;
}
function cookieOptions(req) { return { httpOnly: true, secure: req.secure, sameSite: 'lax', path: '/', maxAge: lifetime }; }

async function createAuthTables(connection) {
  await connection.query(`CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(24) NOT NULL UNIQUE,
    password_hash VARCHAR(220) NOT NULL,
    role ENUM('member', 'admin') NOT NULL DEFAULT 'member',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) CHARACTER SET utf8mb4`);
  await connection.query(`CREATE TABLE IF NOT EXISTS user_sessions (
    token_hash CHAR(64) PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    expires_at DATETIME NOT NULL,
    INDEX idx_session_expiration (expires_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`);
  const username = (process.env.ADMIN_BOOTSTRAP_USERNAME || 'admin').toLowerCase();
  const hash = process.env.ADMIN_BOOTSTRAP_PASSWORD_HASH;
  if (hash) {
    if (!/^[a-z0-9_]{3,24}$/.test(username) || !/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(hash)) throw new Error('Invalid administrator bootstrap configuration');
    // Provision once; restarts do not reset an existing account's password.
    await connection.execute("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin') ON DUPLICATE KEY UPDATE id = id", [username, hash]);
  }
  await connection.query('DELETE FROM user_sessions WHERE expires_at < UTC_TIMESTAMP()');
}

function sessionMiddleware(pool) {
  return (req, res, next) => {
    (async () => {
      req.user = null;
      const token = sessionToken(req);
      if (token) {
        const [rows] = await pool.execute('SELECT u.id, u.username, u.role FROM user_sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()', [digest(token)]);
        if (rows.length) req.user = publicUser(rows[0]);
      }
      next();
    })().catch(() => res.status(503).json({ error: '로그인 상태를 확인하지 못했어요. 다시 시도해주세요.' }));
  };
}
function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: '청첩장을 만들거나 수정하려면 먼저 회원가입 후 로그인해주세요.' });
  next();
}
function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: '로그인이 필요합니다.' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: '관리자만 사용할 수 있는 기능입니다.' });
  next();
}
function checkOrigin(req, res, next) {
  const origin = req.get('Origin');
  if (!origin) return next();
  const local = process.env.NODE_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const allowed = (process.env.CORS_ORIGINS || '').split(',').map(value => value.trim().replace(/\/$/, ''));
  if (origin !== `${req.protocol}://${req.get('host')}` && !local && !allowed.includes(origin)) return res.status(403).json({ error: '허용되지 않은 요청입니다.' });
  next();
}

function createAuthRouter(pool) {
  const router = express.Router();
  router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  const attempts = new Map();
  function limit(req, res, next) {
    const now = Date.now();
    if (attempts.size > 5000) for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
    const key = req.ip;
    const record = attempts.get(key);
    if (record && record.until > now && record.count >= 40) { res.set('Retry-After', String(Math.ceil((record.until - now) / 1000))); return res.status(429).json({ error: '로그인 시도가 많아요. 잠시 후 다시 시도해주세요.' }); }
    attempts.set(key, record?.until > now ? { ...record, count: record.count + 1 } : { count: 1, until: now + 15 * 60 * 1000 });
    next();
  }
  function credentials(body) {
    const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = body?.password;
    if (!/^[a-z0-9_]{3,24}$/.test(username)) throw error('아이디는 영문, 숫자, 밑줄(_)로 3~24자를 입력해주세요.');
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) throw error('비밀번호는 8~128자를 입력해주세요.');
    return { username, password };
  }
  async function signIn(req, res, user) {
    const previous = sessionToken(req);
    if (previous) await pool.execute('DELETE FROM user_sessions WHERE token_hash = ?', [digest(previous)]);
    const token = crypto.randomBytes(32).toString('hex');
    await pool.execute('INSERT INTO user_sessions (token_hash, user_id, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL 7 DAY)', [digest(token), user.id]);
    res.cookie(cookieName, token, cookieOptions(req));
    return publicUser(user);
  }
  router.get('/me', (req, res) => res.json({ user: req.user }));
  router.post('/register', checkOrigin, limit, route(async (req, res) => {
    const { username, password } = credentials(req.body);
    if (username === (process.env.ADMIN_BOOTSTRAP_USERNAME || 'admin').toLowerCase()) throw error('이 아이디는 사용할 수 없습니다.', 409);
    const hash = await hashPassword(password);
    const [result] = await pool.execute("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'member')", [username, hash]);
    const user = await signIn(req, res, { id: result.insertId, username, role: 'member' });
    res.status(201).json({ user });
  }));
  router.post('/login', checkOrigin, limit, route(async (req, res) => {
    const { username, password } = credentials(req.body);
    const [rows] = await pool.execute('SELECT id, username, password_hash, role FROM users WHERE username = ?', [username]);
    const match = await verifyPassword(password, rows[0]?.password_hash || `scrypt$${'0'.repeat(32)}$${'0'.repeat(128)}`);
    if (!rows.length || !match) throw error('아이디 또는 비밀번호가 일치하지 않습니다.', 401);
    const user = await signIn(req, res, rows[0]);
    attempts.delete(req.ip);
    res.json({ user });
  }));
  router.post('/logout', checkOrigin, route(async (req, res) => {
    const token = sessionToken(req);
    if (token) await pool.execute('DELETE FROM user_sessions WHERE token_hash = ?', [digest(token)]);
    res.clearCookie(cookieName, { ...cookieOptions(req), maxAge: undefined });
    res.json({ user: null });
  }));
  return router;
}

function createAdminRouter(pool) {
  const router = express.Router();
  router.use(requireAdmin, (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  router.get('/overview', route(async (req, res) => {
    const [users] = await pool.query('SELECT u.id, u.username, u.role, u.created_at AS createdAt, COUNT(i.id) AS invitationCount FROM users u LEFT JOIN invitations i ON i.owner_id = u.id GROUP BY u.id, u.username, u.role, u.created_at ORDER BY u.id DESC');
    const [rows] = await pool.query('SELECT i.id, i.slug, i.template, i.content, i.owner_id AS ownerId, i.watermark_removed, i.created_at AS createdAt, u.username FROM invitations i LEFT JOIN users u ON u.id = i.owner_id ORDER BY i.id DESC');
    const invitations = rows.map(row => { const content = typeof row.content === 'string' ? JSON.parse(row.content) : row.content; return { id: row.id, slug: row.slug, template: row.template, ownerId: row.ownerId, username: row.username, title: `${content.groom} · ${content.bride}`, watermarkRemoved: !!row.watermark_removed, createdAt: row.createdAt }; });
    res.json({ users, invitations });
  }));
  router.put('/invitations/:slug/watermark', checkOrigin, route(async (req, res) => {
    if (typeof req.body?.watermarkRemoved !== 'boolean') throw error('워터마크 설정을 확인해주세요.');
    const [result] = await pool.execute('UPDATE invitations SET watermark_removed = ? WHERE slug = ?', [req.body.watermarkRemoved ? 1 : 0, req.params.slug]);
    if (!result.affectedRows) throw error('청첩장을 찾을 수 없어요.', 404);
    res.json({ slug: req.params.slug, watermarkRemoved: req.body.watermarkRemoved });
  }));
  return router;
}

module.exports = { hashPassword, verifyPassword, createAuthTables, sessionMiddleware, requireUser, checkOrigin, createAuthRouter, createAdminRouter };
