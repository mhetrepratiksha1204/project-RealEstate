const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFile, spawnSync } = require('child_process');
const { promisify } = require('util');
const path = require('path');
const request = require('supertest');
const { call, ok, token } = require('../test-support/setup');
const app = require('../src/app');

const ID = '64b000000000000000000000';
/** Who may use each endpoint by default. Requests carry no valid body, so 400 and 404 mean "allowed in". */
const ACCESS = {
  'get /users': 'admin', 'post /users': 'admin', 'get /roles': 'admin', [`patch /roles/${ID}`]: 'admin',
  'post /categories': 'admin', 'get /properties': 'admin agent seller', [`patch /properties/${ID}/review`]: 'admin', [`patch /properties/${ID}/agent`]: 'admin',
  'get /marketplace': 'admin buyer2', 'get /wishlist': 'buyer2', 'post /leads': 'buyer2', 'get /leads/pipeline': 'admin agent', [`patch /leads/${ID}/assign`]: 'admin',
  'get /follow-ups': 'admin agent', 'post /site-visits': 'buyer2', 'post /bookings': 'buyer2', [`patch /bookings/${ID}/review`]: 'admin seller',
  'get /rentals': 'admin agent seller buyer2', 'post /rentals': 'admin seller', 'get /tenants': 'admin seller', 'post /maintenance': 'buyer2',
  'get /invoices': 'admin seller buyer2', 'get /payments': 'admin seller buyer2', [`patch /payments/${ID}/review`]: 'admin seller',
  'get /commissions': 'admin agent', [`patch /commissions/${ID}/pay`]: 'admin', 'get /documents': 'admin agent seller buyer2',
  'get /reviews': 'admin agent seller buyer2', 'post /reviews': 'buyer2', [`patch /reviews/${ID}`]: 'admin', 'get /reports': 'admin agent seller', 'post /valuation': 'admin agent seller',
};

test('every endpoint needs a sign-in and the right role', async () => {
  const wrong = [];
  for (const [endpoint, allowed] of Object.entries(ACCESS)) {
    const [method, url] = endpoint.split(' ');
    if ((await call(null, method, url)).status !== 401) wrong.push(`${endpoint} is open to anonymous visitors`);
    for (const who of ['admin', 'agent', 'seller', 'buyer2']) {
      const { status } = await call(who, method, url);
      if (status >= 500) wrong.push(`${endpoint} crashed for ${who}`);
      if ((status !== 403) !== allowed.split(' ').includes(who)) wrong.push(`${endpoint} answered ${who} with ${status}`);
    }
  }
  assert.deepEqual(wrong, []);
});

test('health, CORS, security headers and unknown routes', async () => {
  const health = await request(app).get('/api/health').set('Origin', 'http://localhost:4200');
  assert.equal(health.status, 200);
  assert.equal(health.headers['access-control-allow-origin'], 'http://localhost:4200');
  assert.equal(health.headers['x-content-type-options'], 'nosniff');
  assert.equal(health.headers['x-powered-by'], undefined);
  assert.equal((await request(app).get('/api/health').set('Origin', 'https://evil.test')).headers['access-control-allow-origin'], undefined);
  assert.equal((await call('admin', 'get', '/nothing-here')).status, 404);
});

test('bad input gets a clear answer, never a crash', async () => {
  const broken = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
  assert.deepEqual([broken.status, broken.body.message], [400, 'Request body is not valid JSON']);
  assert.equal((await call('admin', 'get', '/leads?stage[$ne]=NEW&page=-5&limit=99999')).status, 200);
  assert.equal((await request(app).get('/api/auth/me').set('Authorization', 'Bearer forged.token.here')).status, 401);
  const [head, , signature] = token.admin.split('.');
  const payload = Buffer.from(JSON.stringify({ sub: ID, v: 0 })).toString('base64url');
  assert.equal((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${head}.${payload}.${signature}`)).status, 401);
  await ok(call('admin', 'get', '/auth/me'));
});

test('unsafe production settings stop the API from starting', () => {
  const load = (env) => spawnSync(process.execPath, ['-e', "require('./src/config/env')"], { cwd: path.join(__dirname, '..'), encoding: 'utf8', env: { ...process.env, NODE_ENV: 'production', MONGODB_URI: 'x', ...env } });
  assert.match(load({ JWT_SECRET: 'short', CLIENT_ORIGIN: 'https://a.test' }).stderr, /at least 32 characters/);
  assert.equal(load({ JWT_SECRET: 'x'.repeat(40), CLIENT_ORIGIN: 'https://a.test/' }).status, 0);
});

test('a carelessly pasted database address still works', () => {
  const read = (uri) => spawnSync(process.execPath, ['-p', "require('./src/config/env').mongoUri"], { cwd: path.join(__dirname, '..'), encoding: 'utf8', env: { ...process.env, MONGODB_URI: uri } }).stdout.trim();
  assert.equal(read(' "mongodb+srv://u:p@host.test" '), 'mongodb+srv://u:p@host.test/estatepro');
  assert.equal(read('mongodb+srv://u:p@host.test/?w=majority'), 'mongodb+srv://u:p@host.test/estatepro?w=majority');
  assert.equal(read('mongodb://a.test:1,b.test:2/other?w=1'), 'mongodb://a.test:1,b.test:2/other?w=1');
});

test('sign-in attempts are counted per visitor, not per proxy', () => {
  const seen = (env) => spawnSync(process.execPath, ['-p', "require('./src/utils/clientIp')({ ip: '10.0.0.1', get: (name) => ({ 'cf-connecting-ip': '203.0.113.7' })[name] })"], { cwd: path.join(__dirname, '..'), encoding: 'utf8', env: { ...process.env, ...env } }).stdout.trim();
  assert.equal(seen({ RENDER: 'true' }), '203.0.113.7');
  assert.equal(seen({ RENDER: '' }), '10.0.0.1'); // elsewhere anyone could send that header
});

test('the Vercel entry point explains missing settings, and serves the API once configured', async () => {
  const { host, port } = require('mongoose').connection;
  const script = "const s = require('http').createServer(require('./api')).listen(0, async () => { const u = 'http://127.0.0.1:' + s.address().port + '/api/health'; const r = await fetch(u, { headers: { Origin: 'https://project-real-estate-bice.vercel.app' } }); console.log(r.status, r.headers.get('access-control-allow-origin'), await r.text()); process.exit(); });";
  const visit = (env) => promisify(execFile)(process.execPath, ['-e', script], { cwd: path.join(__dirname, '..'), env: { ...process.env, CLIENT_ORIGIN: '', ...env } }).then((r) => r.stdout);
  assert.match(await visit({ MONGODB_URI: '', JWT_SECRET: '' }), /^503 https:\/\/project-real-estate-bice\.vercel\.app .*MONGODB_URI is missing; JWT_SECRET is missing/);
  assert.match(await visit({ MONGODB_URI: `mongodb://${host}:${port}/vercel`, JWT_SECRET: 'x'.repeat(40) }), /^200 https:\/\/project-real-estate-bice\.vercel\.app .*"ok"/m);
});

// Last: it uses up this address's sign-in attempts.
test('repeated wrong passwords are slowed down', async () => {
  let status = 0;
  for (let i = 0; i < 25 && status !== 429; i += 1) status = (await call(null, 'post', '/auth/login', { email: 'admin@x.test', password: `wrong${i}` })).status;
  assert.equal(status, 429);
});
