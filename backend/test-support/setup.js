// Starts a throwaway database with one account per role. Requiring this file registers the hooks.
const { before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-that-is-only-used-here';
process.env.MONGODB_URI = 'set-by-the-test';
const storage = fs.mkdtempSync(path.join(require('os').tmpdir(), 'estatepro-test-'));
process.env.STORAGE_DIR = storage;

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const ensureRoles = require('../src/config/bootstrap');
const users = require('../src/services/user.service');
const PropertyCategory = require('../src/models/PropertyCategory');

const PASSWORD = 'Passw0rd!';
const PHOTO = path.join(__dirname, '..', 'scripts', 'seed-images', '05.jpg');
const HOUR = 3600e3;
let mongo;
const refs = {};
const token = {}; const uid = {};
const uploaded = [];

const call = (who, method, url, body) => {
  const req = request(app)[method](`/api${url}`);
  if (who) req.set('Authorization', `Bearer ${token[who]}`);
  return body ? req.send(body) : req;
};
const ok = async (req, status = 200) => {
  const res = await req;
  assert.equal(res.status, status, JSON.stringify(res.body));
  return res.body.data;
};
const listing = (extra = {}) => ({
  title: 'Quiet two bedroom flat', description: 'A quiet flat on a tree-lined street, close to the metro station.',
  category: refs.category, listingType: 'SALE', price: 9000000, areaSqft: 950, bedrooms: 2, bathrooms: 2, amenities: ['Lift'], highlights: [{ label: 'Facing', value: 'East' }],
  address: { line: '1 Main Road', locality: 'Baner', city: 'Pune', state: 'Maharashtra', pincode: '411045' }, ...extra,
});
async function publish(extra) {
  const p = await ok(call('seller', 'post', '/properties', listing(extra)), 201);
  const withPhoto = await ok(call('seller', 'post', `/properties/${p.id}/images`).attach('images', PHOTO), 201);
  uploaded.push(...withPhoto.images.map((i) => i.url));
  await ok(call('seller', 'post', `/properties/${p.id}/submit`));
  await ok(call('admin', 'patch', `/properties/${p.id}/review`, { decision: 'APPROVED' }));
  return p.id;
}

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  await ensureRoles();
  refs.category = (await PropertyCategory.create({ name: 'Apartment' })).id;
  for (const [key, role] of [['admin', 'ADMIN'], ['agent', 'AGENT'], ['agent2', 'AGENT'], ['seller', 'SELLER'], ['seller2', 'SELLER'], ['buyer2', 'BUYER']]) {
    uid[key] = (await users.create({ name: key, email: `${key}@x.test`, password: PASSWORD, role })).id;
    token[key] = (await ok(call(null, 'post', '/auth/login', { email: `${key}@x.test`, password: PASSWORD }))).token;
  }
});
after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
  fs.rmSync(storage, { recursive: true, force: true });
});

module.exports = { call, ok, listing, publish, token, uid, uploaded, refs, PASSWORD, PHOTO, HOUR };
