const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const mysql = require('mysql2/promise');
const { hashPassword } = require('../auth');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

async function freePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

test('invitation creation, persistence, ownership, uploads and isolated guestbooks', { timeout: 60000 }, async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'invitation-api-test-'));
  const port = await freePort();
  const origin = 'http://127.0.0.1:' + port;
  const adminName = 'qaadmin_' + crypto.randomBytes(5).toString('hex');
  const testPassword = 'TestOnly-Password42!';
  const adminHash = await hashPassword(testPassword);
  const usernames = [adminName];
  let memberCookie, otherCookie, adminCookie;
  const child = spawn(process.execPath, [path.resolve(__dirname, '../server.js')], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', UPLOAD_DIR: directory, ADMIN_BOOTSTRAP_USERNAME: adminName, ADMIN_BOOTSTRAP_PASSWORD_HASH: adminHash },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const slugs = [];
  let connection;
  async function request(route, method = 'GET', body, token) {
    const response = await fetch(origin + route, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Cookie: token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    return { status: response.status, body: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0], headers: response.headers }; 
  }
  const content = {
    template: 'ink', groom: 'Test & Groom', bride: 'Test Bride', date: '2027-01-16T12:10:00+09:00',
    invitationMessage: 'A test invitation.', venue: 'Test Hall', address: 'Test address',
    latitude: null, longitude: null, images: ['/images/images1.jpg'], accounts: { groom: [], bride: [] },
    sections: { guestbook: true },
  };
  const uniqueSlug = () => { const slug = 'qa-' + crypto.randomUUID().slice(0, 18); slugs.push(slug); return slug; };
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Backend startup timed out')), 15000);
      child.stdout.on('data', data => { if (data.toString().includes('Server listening')) { clearTimeout(timer); resolve(); } });
      child.stderr.on('data', data => { clearTimeout(timer); reject(new Error(data.toString())); });
      child.on('exit', code => { clearTimeout(timer); reject(new Error('Backend exited: ' + code)); });
    });
    connection = await mysql.createConnection({ host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME || 'invitation' });
    async function register() { const username = 'qa_' + crypto.randomBytes(6).toString('hex'); usernames.push(username); return request('/api/auth/register', 'POST', { username, password: testPassword, role: 'admin' }); }
    const member = await register(); const otherMember = await register();
    memberCookie = member.cookie; otherCookie = otherMember.cookie;
    adminCookie = (await request('/api/auth/login', 'POST', { username: adminName, password: testPassword })).cookie;
    await t.test('username/password registration and HttpOnly sessions', async () => {
      assert.equal(member.status, 201); assert.equal(member.body.user.role, 'member');
      assert.match(member.headers.get('set-cookie'), /HttpOnly/); assert.match(member.headers.get('set-cookie'), /SameSite=Lax/);
      assert.equal((await request('/api/auth/me', 'GET', undefined, memberCookie)).body.user.id, member.body.user.id);
      assert.equal((await request('/api/auth/register', 'POST', { username: member.body.user.username, password: testPassword })).status, 409);
      assert.equal((await request('/api/auth/register', 'POST', { username: 'x', password: 'short' })).status, 400);
      assert.equal((await request('/api/auth/login', 'POST', { username: member.body.user.username, password: 'WrongPassword42!' })).status, 401);
      const login = await request('/api/auth/login', 'POST', { username: member.body.user.username, password: testPassword });
      assert.equal(login.status, 200);
      assert.equal((await request('/api/auth/logout', 'POST', undefined, login.cookie)).status, 200);
      assert.equal((await request('/api/auth/me', 'GET', undefined, login.cookie)).body.user, null);
      assert.equal((await request('/api/invitations/mine')).status, 401);
      const [rows] = await connection.execute('SELECT password_hash FROM users WHERE id = ?', [member.body.user.id]);
      assert.match(rows[0].password_hash, /^scrypt\$/); assert.ok(!rows[0].password_hash.includes(testPassword));
    });
    const slug = uniqueSlug(), creationToken = crypto.randomBytes(32).toString('hex');
    let first;
    await t.test('custom slug is unique and creation retries recover the same invitation', async () => {
      assert.equal((await request('/api/invitations/availability?slug=' + slug)).body.available, true);
      first = await request('/api/invitations', 'POST', { slug, data: content, creationToken }, memberCookie);
      assert.equal(first.status, 201);
      assert.equal(first.body.editToken, undefined);
      assert.equal((await request('/api/invitations', 'POST', { slug, data: content, creationToken }, memberCookie)).status, 200);
      assert.equal((await request('/api/invitations', 'POST', { slug, data: content }, memberCookie)).status, 409);
      assert.equal((await request('/api/invitations/availability?slug=' + slug)).body.available, false);
      const [rows] = await connection.execute('SELECT COUNT(*) AS count FROM invitations WHERE slug = ?', [slug]);
      assert.equal(rows[0].count, 1);
    });
    await t.test('public reads persist data without exposing ownership credentials', async () => {
      const result = await request('/api/invitations/' + slug);
      assert.equal(result.status, 200);
      assert.equal(result.body.data.groom, content.groom);
      assert.equal(result.body.data.template, 'ink');
      assert.equal(result.body.editToken, undefined);
      assert.equal(result.body.edit_token_hash, undefined);
      assert.ok(!JSON.stringify(result.body).includes(creationToken));
    });
    await t.test('account ownership protects updates and separates invitation lists', async () => {
      assert.equal((await request('/api/invitations/' + slug, 'PUT', { data: content })).status, 401);
      assert.equal((await request('/api/invitations/' + slug, 'PUT', { data: content }, otherCookie)).status, 403);
      assert.equal((await request('/api/invitations/' + slug, 'PUT', { data: { ...content, template: 'blush' } }, memberCookie)).status, 200);
      assert.equal((await request('/api/invitations/' + slug)).body.data.template, 'blush');
    });
    await t.test('watermarks default on and only administrators can change them', async () => {
      assert.equal((await request('/api/invitations', 'POST', { slug: uniqueSlug(), data: content })).status, 401);
      assert.equal((await request('/api/invitations/' + slug)).body.watermarkRemoved, false);
      assert.equal((await request('/api/invitations/mine', 'GET', undefined, memberCookie)).body.some(item => item.slug === slug), true);
      assert.equal((await request('/api/invitations/mine', 'GET', undefined, otherCookie)).body.some(item => item.slug === slug), false);
      const route = '/api/admin/invitations/' + slug + '/watermark';
      assert.equal((await request('/api/admin/overview')).status, 401);
      assert.equal((await request('/api/admin/overview', 'GET', undefined, memberCookie)).status, 403);
      assert.equal((await request(route, 'PUT', { watermarkRemoved: true }, memberCookie)).status, 403);
      const overview = await request('/api/admin/overview', 'GET', undefined, adminCookie);
      assert.equal(overview.status, 200); assert.ok(overview.body.users.some(user => user.username === member.body.user.username));
      assert.equal(overview.body.invitations.find(item => item.slug === slug).ownerId, member.body.user.id);
      assert.ok(!JSON.stringify(overview.body).includes('password'));
      assert.equal((await request('/api/invitations/' + slug, 'PUT', { data: { ...content, watermarkRemoved: true }, watermarkRemoved: true }, memberCookie)).status, 200);
      assert.equal((await request('/api/invitations/' + slug)).body.watermarkRemoved, false);
      assert.equal((await request(route, 'PUT', { watermarkRemoved: 'true' }, adminCookie)).status, 400);
      assert.equal((await request(route, 'PUT', { watermarkRemoved: true }, adminCookie)).status, 200);
      assert.equal((await request('/api/invitations/' + slug)).body.watermarkRemoved, true);
      await request('/api/invitations/' + slug, 'PUT', { data: content }, memberCookie);
      assert.equal((await request('/api/invitations/' + slug)).body.watermarkRemoved, true);
      assert.equal((await request(route, 'PUT', { watermarkRemoved: false }, adminCookie)).status, 200);
      assert.equal((await request('/api/invitations/' + slug)).body.watermarkRemoved, false);
    });
    await t.test('legacy invitations require the original key and cannot be stolen after claiming', async () => {
      const legacySlug = uniqueSlug(), key = crypto.randomBytes(32).toString('hex');
      await connection.execute('INSERT INTO invitations (slug, template, content, edit_token_hash) VALUES (?, ?, ?, ?)', [legacySlug, 'ink', JSON.stringify(content), crypto.createHash('sha256').update(key).digest('hex')]);
      const route = '/api/invitations/' + legacySlug + '/claim';
      assert.equal((await request(route, 'POST', { editToken: 'wrong' }, memberCookie)).status, 403);
      assert.equal((await request(route, 'POST', { editToken: key }, memberCookie)).status, 200);
      assert.equal((await request(route, 'POST', { editToken: key }, otherCookie)).status, 403);
      assert.equal((await request('/api/invitations/' + legacySlug, 'GET', undefined, memberCookie)).body.canEdit, true);
    });
    await t.test('guestbook entries stay with their own invitation', async () => {
      const other = uniqueSlug();
      assert.equal((await request('/api/invitations', 'POST', { slug: other, data: content }, memberCookie)).status, 201);
      assert.equal((await request('/api/invitations/' + slug + '/guestbook', 'POST', { name: ' QA Guest ', message: ' Congratulations! ' })).status, 201);
      const entries = (await request('/api/invitations/' + slug + '/guestbook')).body;
      assert.equal(entries.length, 1);
      assert.equal(entries[0].name, 'QA Guest');
      assert.equal(entries[0].message, 'Congratulations!');
      assert.equal((await request('/api/invitations/' + other + '/guestbook')).body.length, 0);
      assert.equal((await request('/api/invitations/' + slug + '/guestbook', 'POST', { name: ' ', message: 'test' })).status, 400);
      assert.equal((await request('/api/invitations/' + slug, 'PUT', { data: { ...content, sections: { guestbook: false } } }, memberCookie)).status, 200);
      assert.equal((await request('/api/invitations/' + slug + '/guestbook', 'POST', { name: 'QA', message: 'test' })).status, 403);
    });
    await t.test('uploaded photos are stored and served as image bytes', async () => {
      const photo = await fs.readFile(path.resolve(__dirname, '../../frontend/public/images/images1.jpg'));
      const upload = await request('/api/invitations', 'POST', { slug: uniqueSlug(), data: { ...content, images: ['data:image/jpeg;base64,' + photo.toString('base64')] } }, memberCookie);
      assert.equal(upload.status, 201);
      assert.match(upload.body.data.images[0], /^\/api\/media\/[a-f0-9-]+\.jpg$/);
      const response = await fetch(origin + upload.body.data.images[0]);
      assert.equal(response.status, 200);
      assert.match(response.headers.get('content-type'), /image\/jpeg/);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), photo);
    });
    await t.test('direct page URLs contain escaped, invitation-specific sharing metadata', async () => {
      const response = await fetch(origin + '/i/' + slug);
      const html = await response.text();
      assert.equal(response.status, 200);
      assert.ok(html.includes('Test &amp; Groom'));
      assert.ok(html.includes('content="' + origin + '/i/' + slug + '"'));
      assert.ok(html.includes('content="' + origin + '/images/images1.jpg"'));
    });
    await t.test('bad dates, templates, URLs and fake photo formats are rejected', async () => {
      for (const bad of [
        { ...content, date: '2027-02-31T12:10:00+09:00' },
        { ...content, template: 'unknown' },
        { ...content, images: ['https://untrusted.example/photo.jpg'] },
        { ...content, images: ['data:image/png;base64,YmFkLWltYWdl'] },
        { ...content, accounts: { groom: [{ name: 'QA', bank: '', account: '' }] } },
      ]) assert.equal((await request('/api/invitations', 'POST', { slug: uniqueSlug(), data: bad }, memberCookie)).status, 400);
      assert.equal((await request('/api/invitations', 'POST', { slug: '../invalid', data: content }, memberCookie)).status, 400);
      assert.equal((await request('/api/invitations/does-not-exist-' + Date.now())).status, 404);
    });
  } finally {
    if (connection) {
      for (const slug of slugs) await connection.execute('DELETE FROM invitations WHERE slug = ?', [slug]);
      for (const username of usernames) await connection.execute('DELETE FROM users WHERE username = ?', [username]);
      await connection.end();
    }
    child.kill();
    for (const file of await fs.readdir(directory)) await fs.unlink(path.join(directory, file));
    await fs.rmdir(directory);
  }
});
