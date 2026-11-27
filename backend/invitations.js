const express = require('express');
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const { requireUser, checkOrigin } = require('./auth');

const mediaDirectory = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, 'uploads'));
const slugPattern = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const templates = ['ink', 'blush', 'sky'];
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const digest = token => crypto.createHash('sha256').update(token).digest('hex');
const parse = value => typeof value === 'string' ? JSON.parse(value) : value;

async function createInvitationTables(connection) {
  await connection.query(`CREATE TABLE IF NOT EXISTS invitations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(40) NOT NULL UNIQUE,
    template VARCHAR(16) NOT NULL,
    content JSON NOT NULL,
    edit_token_hash CHAR(64) NOT NULL,
    owner_id BIGINT UNSIGNED NULL,
    watermark_removed TINYINT(1) NOT NULL DEFAULT 0,
    INDEX idx_invitation_owner (owner_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) CHARACTER SET utf8mb4`);
  const [ownerColumns] = await connection.query("SHOW COLUMNS FROM invitations LIKE 'owner_id'");
  if (!ownerColumns.length) await connection.query('ALTER TABLE invitations ADD COLUMN owner_id BIGINT UNSIGNED NULL, ADD INDEX idx_invitation_owner (owner_id)');
  const [watermarkColumns] = await connection.query("SHOW COLUMNS FROM invitations LIKE 'watermark_removed'");
  if (!watermarkColumns.length) await connection.query('ALTER TABLE invitations ADD COLUMN watermark_removed TINYINT(1) NOT NULL DEFAULT 0');
  await connection.query(`CREATE TABLE IF NOT EXISTS invitation_guestbook (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    invitation_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_guestbook_invitation FOREIGN KEY (invitation_id) REFERENCES invitations(id) ON DELETE CASCADE
  ) CHARACTER SET utf8mb4`);
  await fs.mkdir(mediaDirectory, { recursive: true });
}

function text(value, label, max, required = false) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) {
    throw fail(`${label}을(를) ${required ? '입력하고 ' : ''}${max}자 이내로 작성해주세요.`);
  }
  return value.trim();
}

function normalizeContent(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw fail('청첩장 내용을 확인해주세요.');
  if (!templates.includes(input.template)) throw fail('템플릿을 선택해주세요.');
  const result = { template: input.template };
  const fields = {
    groom: [30, true], bride: [30, true], coverTitle: [100], tagline: [120],
    invitationTitle: [80], invitationMessage: [2000, true], closingMessage: [500],
    venue: [120, true], address: [200, true], hall: [100],
    groomPhone: [30], bridePhone: [30], groomFather: [30], groomMother: [30], brideFather: [30], brideMother: [30],
    subway: [700], bus: [700], parking: [700],
  };
  for (const [field, [max, required]] of Object.entries(fields)) result[field] = text(input[field], field, max, required);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\+09:00$/.test(input.date || '')) throw fail('예식 날짜와 시간을 확인해주세요.');
  const date = new Date(input.date);
  const year = Number(input.date.slice(0, 4));
  if (!Number.isFinite(date.getTime()) || year < 2020 || year > 2100 || date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }) !== input.date.slice(0, 10)) throw fail('올바른 예식 날짜를 입력해주세요.');
  result.date = input.date;
  const lat = input.latitude, lng = input.longitude;
  if (lat == null && lng == null) { result.latitude = null; result.longitude = null; }
  else {
    if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) throw fail('지도 위치를 확인해주세요.');
    result.latitude = lat; result.longitude = lng;
  }
  result.sections = {};
  for (const section of ['gallery', 'location', 'gift', 'guestbook', 'countdown', 'music']) result.sections[section] = input.sections?.[section] !== false;
  result.accounts = { groom: [], bride: [] };
  for (const side of ['groom', 'bride']) {
    const accounts = input.accounts?.[side] || [];
    if (!Array.isArray(accounts) || accounts.length > 3) throw fail('계좌는 신랑·신부 측 각각 3개까지 등록할 수 있어요.');
    result.accounts[side] = accounts.map(account => ({ name: text(account?.name, '예금주', 30, true), bank: text(account?.bank, '은행', 30, true), account: text(account?.account, '계좌번호', 60, true) }));
  }
  if (!Array.isArray(input.images) || input.images.length < 1 || input.images.length > 10) throw fail('사진을 1~10장 선택해주세요.');
  result.images = input.images;
  return result;
}

async function saveImages(images, created) {
  const result = [];
  for (const image of images) {
    if (typeof image !== 'string') throw fail('사진 형식을 확인해주세요.');
    if (/^\/images\/images(?:[1-9]|10)\.jpg$/.test(image) || /^\/api\/media\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(image)) { result.push(image); continue; }
    const match = /^data:image\/(jpeg|png|webp);base64,([a-zA-Z0-9+/=]+)$/.exec(image);
    if (!match) throw fail('JPG, PNG, WebP 사진만 사용할 수 있어요.');
    const buffer = Buffer.from(match[2], 'base64');
    if (!buffer.length || buffer.length > 2 * 1024 * 1024) throw fail('사진 한 장은 2MB 이내로 등록해주세요.');
    const valid = match[1] === 'jpeg' ? buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255
      : match[1] === 'png' ? buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
        : buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
    if (!valid) throw fail('사진 파일이 올바르지 않아요. 다른 사진을 선택해주세요.');
    const filename = `${crypto.randomUUID()}.${match[1] === 'jpeg' ? 'jpg' : match[1]}`;
    const location = path.join(mediaDirectory, filename);
    await fs.writeFile(location, buffer, { flag: 'wx' });
    created.push(location);
    result.push(`/api/media/${filename}`);
  }
  return result;
}

function createInvitationRouter(pool) {
  const router = express.Router();
  const route = handler => (req, res) => Promise.resolve(handler(req, res)).catch(error => {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: '이미 사용 중인 URL 이름입니다. 다른 이름을 골라주세요.' });
    if (!error.status) console.error('Invitation request failed:', error.code || error.message);
    res.status(error.status || 500).json({ error: error.status ? error.message : '저장 서버에 연결하지 못했어요. 잠시 후 다시 시도해주세요.' });
  });
  const find = async slug => {
    const [rows] = await pool.execute('SELECT id, slug, template, content, edit_token_hash, owner_id, watermark_removed, created_at, updated_at FROM invitations WHERE slug = ?', [slug]);
    if (!rows.length) throw fail('청첩장을 찾을 수 없어요. 주소를 확인해주세요.', 404);
    return rows[0];
  };
  const publicData = (row, user) => ({ slug: row.slug, data: parse(row.content), watermarkRemoved: !!row.watermark_removed, canEdit: !!user && Number(row.owner_id) === Number(user.id), createdAt: row.created_at, updatedAt: row.updated_at });
  router.get('/mine', requireUser, route(async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const [rows] = await pool.execute('SELECT slug, template, content, watermark_removed, created_at FROM invitations WHERE owner_id = ? ORDER BY id DESC', [req.user.id]);
    res.json(rows.map(row => { const data = parse(row.content); return { slug: row.slug, template: row.template, title: `${data.groom} · ${data.bride}`, watermarkRemoved: !!row.watermark_removed, createdAt: row.created_at }; }));
  }));
  router.get('/availability', route(async (req, res) => {
    const slug = String(req.query.slug || '');
    if (!slugPattern.test(slug)) return res.json({ available: false, reason: '영문 소문자, 숫자, 하이픈으로 3~40자를 입력해주세요. 처음과 끝에는 하이픈을 사용할 수 없어요.' });
    const [rows] = await pool.execute('SELECT id FROM invitations WHERE slug = ?', [slug]);
    res.json({ available: rows.length === 0, reason: rows.length ? '이미 사용 중인 주소예요.' : '사용할 수 있는 주소예요.' });
  }));
  router.post('/', requireUser, checkOrigin, route(async (req, res) => {
    const slug = typeof req.body.slug === 'string' ? req.body.slug.trim().toLowerCase() : '';
    if (!slugPattern.test(slug)) throw fail('URL 이름은 영문 소문자, 숫자, 하이픈으로 3~40자를 입력해주세요.');
    const content = normalizeContent(req.body.data);
    if (req.body.creationToken !== undefined && !/^[a-f0-9]{64}$/.test(req.body.creationToken)) throw fail('생성 요청을 확인해주세요.');
    const token = req.body.creationToken || crypto.randomBytes(32).toString('hex');
    const [existing] = await pool.execute('SELECT slug, content, edit_token_hash, owner_id FROM invitations WHERE slug = ?', [slug]);
    if (existing.length) {
      if (Number(existing[0].owner_id) === Number(req.user.id) && existing[0].edit_token_hash === digest(token)) return res.json({ slug, data: parse(existing[0].content) });
      throw fail('이미 사용 중인 URL 이름입니다. 다른 이름을 골라주세요.', 409);
    }
    const created = [];
    try {
      content.images = await saveImages(content.images, created);
      await pool.execute('INSERT INTO invitations (slug, template, content, edit_token_hash, owner_id) VALUES (?, ?, ?, ?, ?)', [slug, content.template, JSON.stringify(content), digest(token), req.user.id]);
    } catch (error) { await Promise.all(created.map(file => fs.unlink(file).catch(() => {}))); throw error; }
    res.status(201).json({ slug, data: content });
  }));
  router.get('/:slug', route(async (req, res) => { res.set('Cache-Control', 'no-store'); res.json(publicData(await find(req.params.slug), req.user)); }));
  router.post('/:slug/claim', requireUser, checkOrigin, route(async (req, res) => {
    const row = await find(req.params.slug);
    const token = typeof req.body?.editToken === 'string' ? req.body.editToken : '';
    if (row.owner_id != null || !token || !crypto.timingSafeEqual(Buffer.from(digest(token)), Buffer.from(row.edit_token_hash))) throw fail('가져올 수 없는 청첩장입니다. 기존 편집 키와 소유 상태를 확인해주세요.', 403);
    const [result] = await pool.execute('UPDATE invitations SET owner_id = ? WHERE id = ? AND owner_id IS NULL', [req.user.id, row.id]);
    if (!result.affectedRows) throw fail('이미 계정에 연결된 청첩장입니다.', 409);
    res.json({ slug: row.slug });
  }));
  router.put('/:slug', requireUser, checkOrigin, route(async (req, res) => {
    const row = await find(req.params.slug);
    if (Number(row.owner_id) !== Number(req.user.id)) throw fail('본인 계정에서 만든 청첩장만 수정할 수 있어요.', 403);
    const content = normalizeContent(req.body.data);
    const created = [];
    try {
      content.images = await saveImages(content.images, created);
      await pool.execute('UPDATE invitations SET template = ?, content = ? WHERE id = ?', [content.template, JSON.stringify(content), row.id]);
    } catch (error) { await Promise.all(created.map(file => fs.unlink(file).catch(() => {}))); throw error; }
    res.json({ slug: row.slug, data: content });
  }));
  router.get('/:slug/guestbook', route(async (req, res) => {
    const invitation = await find(req.params.slug);
    const [rows] = await pool.execute('SELECT id, name, message, created_at FROM invitation_guestbook WHERE invitation_id = ? ORDER BY id DESC', [invitation.id]);
    res.json(rows);
  }));
  router.post('/:slug/guestbook', route(async (req, res) => {
    const invitation = await find(req.params.slug);
    if (parse(invitation.content).sections?.guestbook === false) throw fail('이 청첩장은 방명록을 사용하지 않아요.', 403);
    const name = text(req.body.name, '이름', 100, true), message = text(req.body.message, '메시지', 1000, true);
    await pool.execute('INSERT INTO invitation_guestbook (invitation_id, name, message) VALUES (?, ?, ?)', [invitation.id, name, message]);
    res.status(201).json({ message: '축하의 마음을 남겼어요.' });
  }));
  return router;
}

function createInvitationHtmlHandler(pool) {
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  return async (req, res) => {
    try {
      const [rows] = await pool.execute('SELECT content FROM invitations WHERE slug = ?', [req.params.slug]);
      if (!rows.length) return res.status(404).type('text').send('청첩장을 찾을 수 없습니다. 주소를 확인해주세요.');
      const content = parse(rows[0].content);
      const file = path.join(process.env.FRONTEND_DIST || path.resolve(__dirname, '../frontend/dist'), 'index.html');
      let html = await fs.readFile(file, 'utf8');
      const origin = process.env.PUBLIC_SITE_URL || `${req.protocol}://${req.get('host')}`;
      const title = `${content.groom} · ${content.bride}의 결혼식에 초대합니다`;
      const description = `${new Date(content.date).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })} · ${content.venue}`;
      html = html.replace(/<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`);
      for (const [name, value] of Object.entries({ 'og:title': title, 'og:description': description, 'og:image': origin + content.images[0], 'og:url': origin + '/i/' + req.params.slug })) {
        html = html.replace(new RegExp(`<meta property="${name}" content="[^"]*" \\/>`), `<meta property="${name}" content="${escape(value)}" />`);
      }
      html = html.replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${escape(description)}" />`);
      res.set('Cache-Control', 'no-cache').type('html').send(html);
    } catch (error) {
      console.error('Invitation page failed:', error.code || error.message);
      res.status(503).type('text').send('청첩장을 준비하고 있습니다. 잠시 후 다시 방문해주세요.');
    }
  };
}

module.exports = { createInvitationTables, createInvitationRouter, createInvitationHtmlHandler, mediaDirectory };
