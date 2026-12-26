const { test } = require('node:test');
const assert = require('node:assert/strict');
const { call, ok, publish, token, uid, refs, PASSWORD } = require('../test-support/setup');

test('categories: create, edit, duplicate, protect those in use', async () => {
  const villa = await ok(call('admin', 'post', '/categories', { name: 'Villa', icon: 'fa-house' }), 201);
  assert.equal((await call('admin', 'post', '/categories', { name: 'Villa' })).status, 409);
  assert.equal((await call('admin', 'post', '/categories', { name: 'X' })).status, 400);
  assert.equal((await call('seller', 'post', '/categories', { name: 'Sneaky' })).status, 403);
  await ok(call('admin', 'patch', `/categories/${villa.id}`, { name: 'Villas', isActive: false }));
  const names = async (query = '') => (await ok(call('seller', 'get', `/categories${query}`))).map((c) => c.name);
  assert.deepEqual(await names(), ['Apartment']);
  assert.deepEqual(await names('?all=true'), ['Apartment', 'Villas']);
  await ok(call('admin', 'delete', `/categories/${villa.id}`));
  assert.equal((await call('admin', 'delete', `/categories/${villa.id}`)).status, 404);
  assert.equal((await call('admin', 'patch', `/categories/${villa.id}`, { name: 'Gone' })).status, 404);
  refs.sale = await publish();
  assert.equal((await call('admin', 'delete', `/categories/${refs.category}`)).status, 409);
});

test('user administration: create, search, edit', async () => {
  const body = { name: 'New Agent', email: 'new@x.test', password: PASSWORD, role: 'AGENT', profile: { commissionRate: 2.5, city: 'Pune' } };
  const agent = await ok(call('admin', 'post', '/users', body), 201);
  assert.equal(agent.profile.commissionRate, 2.5);
  assert.equal((await call('admin', 'post', '/users', body)).status, 409);
  assert.deepEqual((await ok(call('admin', 'get', '/users?role=AGENT&status=active&q=new@'))).map((u) => u.id), [agent.id]);
  assert.equal((await ok(call('admin', 'get', '/users?q=.*'))).length, 0, 'search text is not a pattern');
  assert.equal((await ok(call('admin', 'patch', `/users/${agent.id}`, { name: 'Renamed Agent', profile: { commissionRate: 3 } }))).profile.commissionRate, 3);
  assert.equal((await ok(call('admin', 'get', `/users/${agent.id}`))).name, 'Renamed Agent');
  assert.equal((await call('admin', 'get', '/users/64b000000000000000000000')).status, 404);
  assert.equal((await call('admin', 'get', '/users/not-an-id')).status, 400);
});

test('people edit their own profile, but agents cannot raise their commission', async () => {
  await ok(call('admin', 'patch', `/users/${uid.agent}`, { name: 'agent', profile: { commissionRate: 2 } }));
  const me = await ok(call('agent', 'patch', '/auth/me', { name: 'Agent One', phone: '9876543210', profile: { city: 'Mumbai', commissionRate: 90 } }));
  assert.deepEqual([me.name, me.profile.city, me.profile.commissionRate], ['Agent One', 'Mumbai', 2]);
  assert.equal((await call('agent', 'patch', '/auth/me', { name: 'Agent One', phone: 'abc' })).status, 400);
});

test('wishlist and compare', async () => {
  const rent = await publish({ listingType: 'RENT', price: 40000, title: 'Sunny flat to let near park' });
  await ok(call('buyer2', 'post', `/wishlist/${refs.sale}`), 201);
  await ok(call('buyer2', 'post', `/wishlist/${refs.sale}`), 201);
  assert.deepEqual((await ok(call('buyer2', 'get', '/wishlist'))).map((p) => p.id), [refs.sale]);
  assert.equal((await call('buyer2', 'post', '/wishlist/64b000000000000000000000')).status, 404);
  await ok(call('buyer2', 'delete', `/wishlist/${refs.sale}`));
  assert.equal((await ok(call('buyer2', 'get', '/wishlist'))).length, 0);
  assert.deepEqual((await ok(call('buyer2', 'get', `/marketplace/compare?ids=${rent},junk,${refs.sale}`))).map((p) => p.id), [rent, refs.sale]);
  const options = await ok(call('buyer2', 'get', '/marketplace/filters'));
  assert.deepEqual([options.cities, options.amenities], [['Pune'], ['Lift']]);
});

test('notifications can be read one at a time or all together', async () => {
  const unread = async () => (await call('seller', 'get', '/notifications?unread=true')).body;
  const { data, meta } = await unread();
  assert.ok(meta.unread >= 2, 'approvals notify the seller');
  assert.equal((await call('buyer2', 'patch', `/notifications/${data[0].id}/read`)).status, 404);
  await ok(call('seller', 'patch', `/notifications/${data[0].id}/read`));
  assert.equal((await unread()).meta.unread, meta.unread - 1);
  await ok(call('seller', 'patch', '/notifications/read-all'));
  assert.equal((await unread()).meta.unread, 0);
});

test('photo rules: count, type, and choosing a new cover on delete', async () => {
  const p = (await ok(call('seller', 'get', '/properties'))).find((x) => x.id === refs.sale);
  const { PHOTO } = require('../test-support/setup');
  const more = await ok(call('seller', 'post', `/properties/${p.id}/images`).attach('images', PHOTO), 201);
  const cover = more.images.find((i) => i.isCover);
  const left = await ok(call('seller', 'delete', `/properties/${p.id}/images/${cover.id}`));
  assert.equal(left.images.length, 1);
  assert.equal(left.images[0].isCover, true);
  assert.equal((await call('seller', 'post', `/properties/${p.id}/images`)).status, 400);
  assert.equal((await call('seller', 'post', `/properties/${p.id}/images`).attach('images', Buffer.from('x'), { filename: 'a.txt', contentType: 'text/plain' })).status, 400);
  assert.equal((await call('seller', 'post', `/properties/${p.id}/images`).attach('images', Buffer.alloc(5.1 * 1024 * 1024), { filename: 'a.jpg', contentType: 'image/jpeg' })).body.message, 'That file is too large');
  assert.ok(token.seller);
});
