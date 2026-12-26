const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { call, ok, listing, publish, token, uid, uploaded, PASSWORD, PHOTO, HOUR } = require('../test-support/setup');
const { UPLOAD_DIR } = require('../src/middlewares/upload.middleware');

test('registration, login and tokens', async () => {
  const body = { name: 'Buyer One', email: 'Buyer@X.test', password: PASSWORD, role: 'BUYER' };
  const created = await ok(call(null, 'post', '/auth/register', body), 201);
  token.buyer = created.token;
  uid.buyer = created.user.id;
  assert.equal(created.user.email, 'buyer@x.test');
  assert.equal(created.user.passwordHash, undefined);
  assert.equal((await call(null, 'post', '/auth/register', body)).status, 409);
  assert.equal((await call(null, 'post', '/auth/register', { ...body, email: 'z@x.test', role: 'ADMIN' })).status, 400);
  assert.equal((await call(null, 'post', '/auth/login', { email: 'buyer@x.test', password: 'wrong' })).status, 401);
  assert.equal((await call(null, 'post', '/auth/login', { email: { $ne: null }, password: { $ne: null } })).status, 400);
  assert.equal((await call(null, 'get', '/properties')).status, 401);
});

test('logout, password change and deactivation revoke tokens', async () => {
  const login = async (password) => (await ok(call(null, 'post', '/auth/login', { email: 'seller2@x.test', password }))).token;
  await ok(call('seller2', 'post', '/auth/logout'));
  assert.equal((await call('seller2', 'get', '/auth/me')).status, 401);
  token.seller2 = await login(PASSWORD);
  const fresh = await ok(call('seller2', 'patch', '/auth/password', { currentPassword: PASSWORD, newPassword: 'Another1pass' }));
  assert.equal((await call('seller2', 'get', '/auth/me')).status, 401);
  token.seller2 = fresh.token;
  await ok(call('seller2', 'get', '/auth/me'));
  await ok(call('admin', 'patch', `/users/${uid.seller2}/status`, { isActive: false }));
  assert.equal((await call('seller2', 'get', '/auth/me')).status, 401);
  await ok(call('admin', 'patch', `/users/${uid.seller2}/status`, { isActive: true }));
  token.seller2 = await login('Another1pass');
  assert.equal((await call('admin', 'patch', `/users/${uid.admin}/status`, { isActive: false })).status, 400);
});

test('roles are enforced by the API and follow permission edits', async () => {
  assert.equal((await call('buyer', 'get', '/users')).status, 403);
  assert.equal((await call('buyer', 'post', '/properties', listing())).status, 403);
  assert.equal((await call('seller', 'post', '/leads', {})).status, 403);
  const { roles } = await ok(call('admin', 'get', '/roles'));
  const buyer = roles.find((r) => r.key === 'BUYER');
  await ok(call('admin', 'patch', `/roles/${buyer.id}`, { permissions: buyer.permissions.filter((p) => p !== 'wishlist:use') }));
  assert.equal((await call('buyer', 'get', '/wishlist')).status, 403);
  await ok(call('admin', 'patch', `/roles/${buyer.id}`, { permissions: buyer.permissions }));
  await ok(call('buyer', 'get', '/wishlist'));
  const admin = roles.find((r) => r.key === 'ADMIN');
  assert.equal((await call('admin', 'patch', `/roles/${admin.id}`, { permissions: [] })).status, 400);
});

test('listing: draft, photos, rejection, approval, and re-review on edit', async () => {
  const bad = await call('seller', 'post', '/properties', listing({ price: -1, address: { ...listing().address, pincode: '1' } }));
  assert.deepEqual(bad.body.errors.map((e) => e.field).sort(), ['address.pincode', 'price']);
  const p = await ok(call('seller', 'post', '/properties', listing({ approvalStatus: 'APPROVED', views: 999 })), 201);
  assert.equal(p.approvalStatus, 'DRAFT');
  assert.equal(p.views, 0);
  assert.equal((await call('seller', 'post', `/properties/${p.id}/submit`)).status, 400);
  assert.equal((await call('seller2', 'get', `/properties/${p.id}`)).status, 404);
  const fake = await call('seller', 'post', `/properties/${p.id}/images`).attach('images', Buffer.from('<script>'), { filename: 'a.jpg', contentType: 'image/jpeg' });
  assert.equal(fake.status, 400);
  const withPhotos = await ok(call('seller', 'post', `/properties/${p.id}/images`).attach('images', PHOTO).attach('images', PHOTO), 201);
  uploaded.push(...withPhotos.images.map((i) => i.url));
  const second = withPhotos.images.find((i) => !i.isCover);
  // A host that wipes its disk must not lose photos.
  const web = require('supertest')(require('../src/app'));
  fs.rmSync(path.join(UPLOAD_DIR, path.basename(second.url)));
  const photo = await web.get(second.url);
  assert.equal(photo.status, 200);
  assert.equal(photo.body.length, fs.statSync(PHOTO).size);
  assert.equal((await web.get('/uploads/missing.jpg')).status, 404);
  const recovered = await ok(call('seller', 'patch', `/properties/${p.id}/images/${second.id}/cover`));
  assert.deepEqual(recovered.images.map((i) => [i.id === second.id, i.isCover]), [[true, true], [false, false]]);
  await ok(call('seller', 'post', `/properties/${p.id}/submit`));
  assert.equal((await call('seller', 'patch', `/properties/${p.id}/review`, { decision: 'APPROVED' })).status, 403);
  assert.equal((await call('admin', 'patch', `/properties/${p.id}/review`, { decision: 'REJECTED' })).status, 400);
  await ok(call('admin', 'patch', `/properties/${p.id}/review`, { decision: 'REJECTED', reason: 'Blurry photos' }));
  assert.equal((await call('buyer', 'get', `/marketplace/${p.id}`)).status, 404);
  await ok(call('seller', 'post', `/properties/${p.id}/submit`));
  await ok(call('admin', 'patch', `/properties/${p.id}/review`, { decision: 'APPROVED' }));
  const seen = await ok(call('buyer', 'get', `/marketplace/${p.id}`));
  assert.equal(seen.property.owner, undefined);
  const edited = await ok(call('seller', 'patch', `/properties/${p.id}`, listing({ price: 1 })));
  assert.equal(edited.approvalStatus, 'PENDING');
  await ok(call('seller', 'delete', `/properties/${p.id}`));
  assert.equal(fs.existsSync(path.join(UPLOAD_DIR, path.basename(second.url))), false);
  assert.equal((await web.get(second.url)).status, 404, 'deleted photos are gone from the database too');
});

test('marketplace search filters', async () => {
  await publish({ title: 'Cheap rental flat', listingType: 'RENT', price: 20000, bedrooms: 1 });
  await publish({ title: 'Large family (home)', price: 30000000, bedrooms: 5 });
  const find = async (qs) => (await ok(call('buyer', 'get', `/marketplace?${qs}`))).map((p) => p.title);
  assert.deepEqual(await find('listingType=RENT'), ['Cheap rental flat']);
  assert.deepEqual(await find('bedrooms=3'), ['Large family (home)']);
  assert.deepEqual(await find('minPrice=100&maxPrice=50000'), ['Cheap rental flat']);
  assert.deepEqual(await find('q=(home)'), ['Large family (home)']);
  assert.deepEqual(await find('city=Delhi'), []);
  assert.equal((await find('sort=priceDesc'))[0], 'Large family (home)');
  assert.deepEqual(await find('city[$ne]=Pune&q=cheap'), ['Cheap rental flat']);
});

test('core flow: enquiry, assignment, follow-up, visit, booking', async () => {
  const id = await publish();
  await ok(call('buyer', 'post', `/wishlist/${id}`), 201);
  assert.equal((await ok(call('buyer', 'get', '/wishlist'))).length, 1);

  const enquiry = { property: id, message: 'I would like to know more' };
  const lead = await ok(call('buyer', 'post', '/leads', enquiry), 201);
  assert.equal((await call('buyer', 'post', '/leads', enquiry)).status, 409);
  assert.equal((await call('agent', 'get', `/leads/${lead.id}`)).status, 404);
  await ok(call('admin', 'patch', `/leads/${lead.id}/assign`, { agent: uid.agent }));
  assert.equal((await call('admin', 'patch', `/leads/${lead.id}/assign`, { agent: uid.seller })).status, 400);
  assert.equal((await call('agent2', 'get', `/leads/${lead.id}`)).status, 404);

  await ok(call('agent', 'post', '/follow-ups', { lead: lead.id, type: 'CALL', notes: 'Spoke to buyer' }), 201);
  const reminder = await ok(call('agent', 'post', '/follow-ups', { lead: lead.id, type: 'CALL', notes: 'Ring back', dueAt: new Date(Date.now() + HOUR) }), 201);
  assert.equal((await ok(call('agent', 'get', '/follow-ups?view=upcoming'))).length, 1);
  await ok(call('agent', 'patch', `/follow-ups/${reminder.id}/complete`));
  const stage = async () => (await ok(call('agent', 'get', `/leads/${lead.id}`))).lead.stage;
  assert.equal(await stage(), 'CONTACTED');
  assert.equal((await ok(call('buyer', 'get', `/leads/${lead.id}`))).followUps.length, 0);
  assert.equal((await call('agent', 'patch', `/leads/${lead.id}/stage`, { stage: 'CONVERTED' })).status, 400);

  assert.equal((await call('buyer', 'post', '/site-visits', { property: id, scheduledAt: new Date(Date.now() - HOUR) })).status, 400);
  const visit = await ok(call('buyer', 'post', '/site-visits', { property: id, scheduledAt: new Date(Date.now() + HOUR) }), 201);
  assert.equal((await call('buyer', 'patch', `/site-visits/${visit.id}/status`, { status: 'CONFIRMED' })).status, 403);
  assert.equal((await call('agent', 'patch', `/site-visits/${visit.id}/status`, { status: 'RESCHEDULED' })).status, 400);
  await ok(call('agent', 'patch', `/site-visits/${visit.id}/status`, { status: 'CONFIRMED' }));
  assert.equal(await stage(), 'SITE_VISIT');

  const mine = await ok(call('buyer', 'post', '/bookings', { property: id, offerAmount: 8800000 }), 201);
  const rival = await ok(call('buyer2', 'post', '/bookings', { property: id, offerAmount: 8900000 }), 201);
  assert.equal(await stage(), 'NEGOTIATION');
  assert.equal((await call('agent', 'patch', `/bookings/${mine.id}/review`, { decision: 'APPROVED' })).status, 403);
  assert.equal((await call('seller2', 'patch', `/bookings/${mine.id}/review`, { decision: 'APPROVED' })).status, 404);
  const decide = (who, b) => call(who, 'patch', `/bookings/${b.id}/review`, { decision: 'APPROVED' });
  const race = await Promise.all([decide('seller', mine), decide('admin', rival)]);
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
  const [won, lost, winner] = race[0].status === 200 ? [mine, rival, 'buyer'] : [rival, mine, 'buyer2'];
  assert.equal((await call('buyer', 'get', `/marketplace/${id}`)).body.data.property.availability, 'RESERVED');

  await ok(call(winner, 'patch', `/bookings/${won.id}/cancel`));
  assert.equal((await call('buyer', 'get', `/marketplace/${id}`)).body.data.property.availability, 'AVAILABLE');
  await ok(decide('seller', lost));
  assert.equal((await call('seller', 'patch', `/bookings/${lost.id}/confirm`)).status, 409, 'needs payment first');
  const { invoice } = (await ok(call('seller', 'get', '/bookings'))).find((b) => b.id === lost.id);
  await ok(call('seller', 'post', '/payments', { invoice: invoice.id, method: 'UPI', paidOn: new Date() }), 201);
  await ok(call('seller', 'patch', `/bookings/${lost.id}/confirm`));
  assert.equal((await call('buyer', 'get', `/marketplace/${id}`)).body.data.property.availability, 'SOLD');
  assert.equal((await call('buyer2', 'post', '/site-visits', { property: id, scheduledAt: new Date(Date.now() + HOUR) })).status, 409);
  const board = await ok(call('admin', 'get', '/leads/pipeline'));
  assert.equal(board.find((c) => c.stage === 'CONVERTED').total, 1);
  assert.equal((await call('seller', 'delete', `/properties/${id}`)).status, 409);
});

test('deactivating an agent returns open leads to the unassigned queue', async () => {
  const id = await publish({ title: 'Another nice flat' });
  await ok(call('admin', 'patch', `/properties/${id}/agent`, { agent: uid.agent2 }));
  const lead = await ok(call('buyer', 'post', '/leads', { property: id, message: 'Is this available?' }), 201);
  assert.equal(lead.agent.id, uid.agent2);
  await ok(call('admin', 'patch', `/users/${uid.agent2}/status`, { isActive: false }));
  const queue = await ok(call('admin', 'get', '/leads?unassigned=true'));
  assert.ok(queue.some((l) => l.id === lead.id));
});

test('dashboards and notifications load for every role', async () => {
  for (const who of ['admin', 'agent', 'buyer', 'seller']) {
    const data = await ok(call(who, 'get', '/dashboard'));
    assert.equal(data.cards.length, 4, who);
    if (data.enquiries) assert.equal(data.enquiries.length, 6);
  }
  assert.ok((await ok(call('admin', 'get', '/dashboard'))).enquiries[5].total >= 2);
  const res = await call('seller', 'get', '/notifications');
  assert.ok(res.body.meta.unread > 0);
  await ok(call('seller', 'patch', '/notifications/read-all'));
  assert.equal((await call('seller', 'get', '/notifications')).body.meta.unread, 0);
});
