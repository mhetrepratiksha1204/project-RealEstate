const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { call, ok, publish, uid, token, PASSWORD, PHOTO, HOUR } = require('../test-support/setup');
const ensureRoles = require('../src/config/bootstrap');
const { PRIVATE_DIR } = require('../src/middlewares/upload.middleware');
const { runJobs } = require('../src/services/jobs');
const { addMonths } = require('../src/utils/dates');
const Role = require('../src/models/Role');
const Rental = require('../src/models/Rental');
const Notification = require('../src/models/Notification');
const Invoice = require('../src/models/Invoice');
const SiteVisit = require('../src/models/SiteVisit');

const DAY = 24 * HOUR;
const pay = (invoice, extra) => ({ invoice, method: 'UPI', transactionRef: 'T1', paidOn: new Date(), ...extra });
const notes = async (who) => (await ok(call(who, 'get', '/notifications?limit=100'))).map((n) => n.title);
let property; let booking; let rental;

test('a tenant registers', async () => {
  const session = await ok(call(null, 'post', '/auth/register', { name: 'Tina Tenant', email: 'buyer@x.test', password: PASSWORD, role: 'BUYER' }), 201);
  token.buyer = session.token;
  uid.buyer = session.user.id;
});

test('month arithmetic keeps to the end of short months', () => {
  const at = (d, n) => addMonths(new Date(d), n).toISOString().slice(0, 10);
  assert.equal(at('2026-01-31', 1), '2026-02-28');
  assert.equal(at('2026-01-31', 2), '2026-03-31');
  assert.equal(at('2026-11-15', 3), '2027-02-15');
});

test('booking payment: buyer reports, owner verifies, commission is earned', async () => {
  property = await publish({ title: 'Family flat for rent', listingType: 'RENT', price: 50000 });
  await ok(call('admin', 'patch', `/properties/${property}/agent`, { agent: uid.agent }));
  booking = await ok(call('buyer', 'post', '/bookings', { property, offerAmount: 48000 }), 201);
  await ok(call('seller', 'patch', `/bookings/${booking.id}/review`, { decision: 'APPROVED' }));
  const [invoice] = await ok(call('buyer', 'get', '/invoices'));
  assert.equal(invoice.total, 96000); // two months' deposit by default
  assert.equal((await call('buyer2', 'get', `/invoices/${invoice.id}`)).status, 404);
  assert.equal((await call('agent', 'get', '/invoices')).status, 403);

  const first = await ok(call('buyer', 'post', '/payments', pay(invoice.id, { amount: 1, status: 'VERIFIED' })), 201);
  assert.deepEqual([first.status, first.amount], ['PENDING', 96000]);
  assert.equal((await call('buyer', 'post', '/payments', pay(invoice.id))).status, 409);
  assert.equal((await call('buyer', 'patch', `/payments/${first.id}/review`, { decision: 'VERIFIED' })).status, 403);
  assert.equal((await call('seller', 'patch', `/bookings/${booking.id}/confirm`)).status, 409);
  await ok(call('seller', 'patch', `/payments/${first.id}/review`, { decision: 'REJECTED', reason: 'Not received' }));
  const second = await ok(call('buyer', 'post', '/payments', pay(invoice.id)), 201);
  const race = await Promise.all(['seller', 'admin'].map((w) => call(w, 'patch', `/payments/${second.id}/review`, { decision: 'VERIFIED' })));
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await call('buyer', 'patch', `/bookings/${booking.id}/cancel`)).status, 409, 'paid bookings need an admin');
  await ok(call('seller', 'patch', `/bookings/${booking.id}/confirm`));

  const [commission] = await ok(call('agent', 'get', '/commissions'));
  assert.equal(commission.amount, 48000 * 12 * 0.02);
  assert.equal((await call('agent', 'patch', `/commissions/${commission.id}/pay`)).status, 403);
  await ok(call('admin', 'patch', `/commissions/${commission.id}/pay`));
  assert.equal((await call('admin', 'patch', `/commissions/${commission.id}/pay`)).status, 409);
});

test('admin cancelling a paid booking refunds it and reopens the property', async () => {
  const id = await publish({ title: 'Flat that falls through' });
  const b = await ok(call('buyer2', 'post', '/bookings', { property: id, offerAmount: 5000000 }), 201);
  await ok(call('seller', 'patch', `/bookings/${b.id}/review`, { decision: 'APPROVED', bookingAmount: 75000 }));
  const invoice = (await ok(call('buyer2', 'get', '/invoices')))[0];
  assert.equal(invoice.total, 75000);
  await ok(call('seller', 'post', '/payments', pay(invoice.id)), 201);
  await ok(call('admin', 'patch', `/bookings/${b.id}/cancel`));
  const after = await ok(call('buyer2', 'get', `/invoices/${invoice.id}`));
  assert.deepEqual([after.invoice.status, after.payments[0].status], ['REFUNDED', 'REFUNDED']);
  assert.equal((await ok(call('buyer', 'get', `/marketplace/${id}`))).property.availability, 'AVAILABLE');
});

test('rental agreement bills each month once', async () => {
  const awaiting = await ok(call('seller', 'get', '/rentals/awaiting-agreement'));
  assert.deepEqual(awaiting.map((b) => b.id), [booking.id]);
  const startDate = new Date(Date.now() - 40 * DAY).toISOString().slice(0, 10);
  const body = { booking: booking.id, startDate, termMonths: 11, monthlyRent: 48000, tenant: { occupants: 3 } };
  assert.equal((await call('buyer', 'post', '/rentals', body)).status, 403);
  assert.equal((await call('seller2', 'post', '/rentals', body)).status, 404);
  assert.equal((await call('seller', 'post', '/rentals', { ...body, startDate: '2020-01-01' })).status, 400);
  rental = await ok(call('seller', 'post', '/rentals', body), 201);
  assert.equal(rental.deposit, 96000);
  assert.equal((await call('seller', 'post', '/rentals', body)).status, 409);

  const rent = () => Invoice.countDocuments({ rental: rental.id });
  assert.equal(await rent(), 2);
  await Promise.all([runJobs(), runJobs()]);
  assert.equal(await rent(), 2, 'repeating the job bills nothing twice');
  await runJobs(new Date(Date.now() + 5 * 366 * DAY));
  assert.equal(await rent(), 11, 'billing stops at the end of the term');
  await Invoice.deleteMany({ rental: rental.id, dueDate: { $gt: new Date() } });
  await Rental.updateOne({ _id: rental.id }, { $unset: { expiryNotifiedAt: 1 } });
  // Undo the notices from the jump ahead in time.
  await Invoice.updateMany({ rental: rental.id }, { $unset: { overdueNotifiedAt: 1 } });
  await Notification.deleteMany({ title: 'Invoice overdue' });

  const [tenant] = await ok(call('seller', 'get', '/tenants'));
  assert.deepEqual([tenant.occupants, tenant.rentals.length], [3, 1]);
  assert.equal((await call('seller2', 'patch', `/tenants/${tenant.id}`, { occupants: 9 })).status, 404);
  const summary = await ok(call('seller', 'get', '/rentals/summary'));
  assert.deepEqual([summary.occupied, summary.outstanding, summary.overdue], [1, 96000, 96000]);
});

test('reminders are sent once', async () => {
  const [lead] = await ok(call('agent', 'get', '/leads'));
  const again = await publish({ title: 'Flat for a follow-up' });
  await ok(call('admin', 'patch', `/properties/${again}/agent`, { agent: uid.agent }));
  const open = await ok(call('buyer2', 'post', '/leads', { property: again, message: 'Is it available soon?' }), 201);
  assert.notEqual(open.id, lead.id);
  await ok(call('agent', 'post', '/follow-ups', { lead: open.id, type: 'CALL', notes: 'Ring back', dueAt: new Date(Date.now() + HOUR) }), 201);
  await runJobs(new Date(Date.now() + 2 * HOUR));
  await runJobs(new Date(Date.now() + 3 * HOUR));
  assert.equal((await notes('agent')).filter((t) => t === 'Follow-up due').length, 1);
  assert.equal((await notes('buyer')).filter((t) => t === 'Invoice overdue').length, 2);
});

test('maintenance: tenant raises, owner works it', async () => {
  const body = { rental: rental.id, title: 'Kitchen tap leaks', description: 'Water drips all night long', category: 'PLUMBING', priority: 'HIGH' };
  assert.equal((await call('buyer2', 'post', '/maintenance', body)).status, 404);
  const request = await ok(call('buyer', 'post', '/maintenance', body), 201);
  assert.equal((await call('buyer', 'patch', `/maintenance/${request.id}`, { status: 'RESOLVED' })).status, 403);
  await ok(call('agent', 'patch', `/maintenance/${request.id}`, { status: 'IN_PROGRESS', note: 'Plumber booked' }));
  assert.equal((await call('buyer', 'patch', `/maintenance/${request.id}`, { status: 'CANCELLED' })).status, 409);
  const done = await ok(call('seller', 'patch', `/maintenance/${request.id}`, { status: 'RESOLVED' }));
  assert.deepEqual(done.updates.map((u) => u.status), ['OPEN', 'IN_PROGRESS', 'RESOLVED']);
});

test('documents stay private unless shared', async () => {
  const send = (who, fields, file = PHOTO, options) => {
    const req = call(who, 'post', '/documents');
    Object.entries(fields).forEach(([k, v]) => req.field(k, v));
    return file ? req.attach('file', file, options) : req;
  };
  const count = () => fs.readdirSync(PRIVATE_DIR).length;
  const cached = new Set(fs.readdirSync(PRIVATE_DIR));
  const start = count();
  const own = await ok(send('buyer', { title: 'My ID card', type: 'IDENTITY', rental: rental.id }), 201);
  const shared = await ok(send('buyer', { title: 'Signed agreement', type: 'AGREEMENT', rental: rental.id, shared: 'true' }), 201);
  assert.equal(own.storedName, undefined);
  assert.equal((await send('buyer', { title: 'x', type: 'IDENTITY' })).status, 400);
  assert.equal((await send('buyer2', { title: 'Sneaky file', type: 'OTHER', rental: rental.id })).status, 404);
  assert.equal((await send('buyer', { title: 'Fake pdf', type: 'OTHER' }, Buffer.from('<html>'), { filename: 'a.pdf', contentType: 'application/pdf' })).status, 400);
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(count(), start + 2, 'rejected uploads leave no file');

  assert.deepEqual((await ok(call('seller', 'get', '/documents'))).map((d) => d.id), [shared.id]);
  assert.equal((await call('seller', 'get', `/documents/${own.id}/file`)).status, 404);
  assert.equal((await call('buyer2', 'get', `/documents/${shared.id}/file`)).status, 404);
  assert.equal((await call(null, 'get', `/documents/${shared.id}/file`)).status, 401);
  fs.readdirSync(PRIVATE_DIR).forEach((name) => cached.has(name) || fs.rmSync(path.join(PRIVATE_DIR, name))); // the host wipes its disk
  const file = await call('seller', 'get', `/documents/${shared.id}/file`);
  assert.equal(file.body.length ?? file.text.length, fs.statSync(PHOTO).size);
  assert.equal(file.status, 200);
  assert.match(file.headers['content-disposition'], /^attachment/);
  assert.equal((await call('seller', 'delete', `/documents/${shared.id}`)).status, 404);
  await ok(call('buyer', 'delete', `/documents/${shared.id}`));
  await ok(call('buyer', 'delete', `/documents/${own.id}`));
  assert.equal(count(), start);
});

test('reviews need a real interaction', async () => {
  const review = { property, rating: 4, agentRating: 5, comment: 'Clean, quiet and as described' };
  assert.equal((await call('buyer2', 'post', '/reviews', review)).status, 403);
  assert.deepEqual((await ok(call('buyer', 'get', '/reviews/eligible'))).map((p) => p.id), [property]);
  const saved = await ok(call('buyer', 'post', '/reviews', review), 201);
  assert.equal((await call('buyer', 'post', '/reviews', review)).status, 409);
  const shown = async () => (await ok(call('buyer2', 'get', `/marketplace/${property}`))).reviews;
  const page = await shown();
  assert.deepEqual([page.average, page.agent.average, page.items[0].author], [4, 5, 'Tina']);
  assert.equal((await call('seller', 'patch', `/reviews/${saved.id}`, { hidden: true })).status, 403);
  await ok(call('admin', 'patch', `/reviews/${saved.id}`, { hidden: true }));
  assert.equal((await shown()).count, 0);
  assert.equal(await SiteVisit.countDocuments({ status: 'COMPLETED' }), 0);
});

test('valuation uses comparables and says when there are too few', async () => {
  const { category } = (await ok(call('seller', 'get', `/properties/${property}`)));
  const ask = (extra) => ok(call('seller', 'post', '/valuation', { category: category.id, city: 'pune', listingType: 'SALE', areaSqft: 1000, ...extra }));
  assert.equal((await ask()).basis, 'NOT_ENOUGH_DATA');
  await publish({ title: 'Comparable number one', price: 19000000 });
  const result = await ask();
  assert.equal(result.basis, 'CITY');
  assert.equal(result.count, 3);
  assert.equal(result.estimate, Math.round((9000000 / 950) * 1000));
  assert.equal((await call('buyer', 'post', '/valuation', {})).status, 403);
});

test('reports follow the role', async () => {
  const admin = await ok(call('admin', 'get', '/reports'));
  assert.equal(admin.leads.agents[0].converted, 1);
  assert.equal(admin.payments.methods.find((m) => m.name === 'UPI').total, 96000);
  assert.equal(admin.payments.monthly.length, 6);
  assert.equal((await ok(call('agent', 'get', '/reports'))).payments, null);
  assert.equal((await ok(call('seller2', 'get', '/reports'))).leads.stages[0].total, 0);
  assert.equal((await call('buyer', 'get', '/reports')).status, 403);
  assert.equal((await call('admin', 'get', '/reports?from=2026-05-01&to=2026-01-01')).status, 400);
  assert.equal((await call('admin', 'get', '/reports?from=nonsense')).status, 400);
});

test('renewing and ending a tenancy', async () => {
  const renewed = await ok(call('seller', 'patch', `/rentals/${rental.id}/renew`, { months: 12, monthlyRent: 52000 }));
  assert.equal(renewed.termMonths, 23);
  assert.equal((await call('buyer', 'patch', `/rentals/${rental.id}/end`, { reason: 'Moving out' })).status, 403);
  await ok(call('seller', 'patch', `/rentals/${rental.id}/end`, { reason: 'Tenant is moving out' }));
  assert.equal((await call('seller', 'patch', `/rentals/${rental.id}/end`, { reason: 'Tenant is moving out' })).status, 409);
  assert.equal(await Invoice.countDocuments({ rental: rental.id, status: 'DUE', dueDate: { $gt: new Date() } }), 0);
  assert.equal(await Invoice.countDocuments({ rental: rental.id, status: 'DUE' }), 2, 'past rent is still owed');
  assert.equal((await call('buyer', 'post', '/maintenance', { rental: rental.id, title: 'Too late now', description: 'The tenancy has ended', category: 'OTHER', priority: 'LOW' })).status, 409);
  const next = await ok(call('buyer2', 'post', '/bookings', { property, offerAmount: 50000 }), 201);
  await ok(call('seller', 'patch', `/bookings/${next.id}/review`, { decision: 'APPROVED' }));
});

test('upgrading adds new permissions but keeps an admin\'s removals', async () => {
  await Role.updateOne({ key: 'BUYER' }, { $pull: { permissions: { $in: ['wishlist:use', 'reviews:create'] } }, $unset: { knownPermissions: 1 } });
  await ensureRoles();
  const { permissions } = await Role.findOne({ key: 'BUYER' });
  assert.ok(permissions.includes('reviews:create'));
  assert.ok(!permissions.includes('wishlist:use'));
  await Role.updateOne({ key: 'BUYER' }, { $pull: { permissions: 'reviews:create' } });
  await ensureRoles();
  assert.ok(!(await Role.findOne({ key: 'BUYER' })).permissions.includes('reviews:create'));
});
