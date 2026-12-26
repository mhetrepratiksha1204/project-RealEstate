// Fills an empty database with demo data. `npm run seed -- --reset` wipes the database first.
const fs = require('fs/promises');
const path = require('path');
const mongoose = require('mongoose');
const env = require('../src/config/env');
const connectDb = require('../src/config/db');
const ensureRoles = require('../src/config/bootstrap');
const { UPLOAD_DIR } = require('../src/middlewares/upload.middleware');
const userService = require('../src/services/user.service');
const User = require('../src/models/User');
const PropertyCategory = require('../src/models/PropertyCategory');
const Property = require('../src/models/Property');
const PropertyImage = require('../src/models/PropertyImage');
const Lead = require('../src/models/Lead');
const FollowUp = require('../src/models/FollowUp');
const SiteVisit = require('../src/models/SiteVisit');
const Booking = require('../src/models/Booking');
const Rental = require('../src/models/Rental');
const Tenant = require('../src/models/Tenant');
const Invoice = require('../src/models/Invoice');
const Payment = require('../src/models/Payment');
const Commission = require('../src/models/Commission');
const MaintenanceRequest = require('../src/models/MaintenanceRequest');
const Document = require('../src/models/Document');
const Review = require('../src/models/Review');
const Counter = require('../src/models/Counter');
const files = require('../src/utils/files');
const billing = require('../src/services/billing.service');
const { addMonths } = require('../src/utils/dates');
const { PRIVATE_DIR } = require('../src/middlewares/upload.middleware');
const Notification = require('../src/models/Notification');
const { BuyerProfile } = require('../src/models/profiles');

const password = process.env.SEED_PASSWORD;
const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (d, hour = 11) => { const t = new Date(Date.now() + d * DAY); t.setHours(hour, 0, 0, 0); return t; };

const PEOPLE = [
  ['admin', 'Meera Nair', 'ADMIN'],
  ['agent', 'Arjun Mehta', 'AGENT', { licenseNo: 'MH-A-51820', city: 'Mumbai', experienceYears: 6, commissionRate: 2 }],
  ['agent2', 'Kavya Reddy', 'AGENT', { licenseNo: 'KA-A-20317', city: 'Bengaluru', experienceYears: 3, commissionRate: 1.5 }],
  ['seller', 'Rohan Kapoor', 'SELLER', { companyName: 'Kapoor Estates', address: 'Bandra West, Mumbai' }],
  ['seller2', 'Ananya Iyer', 'SELLER', { companyName: '', address: 'Indiranagar, Bengaluru' }],
  ['buyer', 'Vikram Shah', 'BUYER', { preferredCity: 'Pune', budgetMax: 30000000 }],
  ['buyer2', 'Sara Thomas', 'BUYER', { preferredCity: 'Bengaluru', budgetMax: 90000 }],
  ['buyer3', 'Imran Qureshi', 'BUYER', { preferredCity: 'Mumbai', budgetMax: 60000000 }],
];
const CATEGORIES = [
  ['Apartment', 'fa-building', true], ['Villa', 'fa-house-chimney', true], ['Independent House', 'fa-house', true],
  ['Office Space', 'fa-briefcase', false], ['Plot', 'fa-map', false],
];
const HOME = ['Covered parking', 'Power backup', '24x7 security', 'Lift'];
const LUX = ['Swimming pool', 'Private garden', 'Covered parking', 'Clubhouse', '24x7 security'];
// title, category, type, price, sqft, bed, bath, furnishing, locality, city, state, pin, images, owner, agent, approval, amenities
const LISTINGS = [
  ['Poolside villa with sun terrace', 'Villa', 'SALE', 48500000, 4200, 4, 5, 'SEMI_FURNISHED', 'Koregaon Park', 'Pune', 'Maharashtra', '411001', [1, 8, 14], 'seller', 'agent', 'APPROVED', LUX],
  ['Glass-front family home near the lake', 'Independent House', 'SALE', 62000000, 5100, 5, 5, 'FURNISHED', 'Powai', 'Mumbai', 'Maharashtra', '400076', [2, 11, 8], 'seller', 'agent', 'APPROVED', LUX],
  ['Timber and glass garden house', 'Independent House', 'SALE', 35500000, 3600, 4, 4, 'SEMI_FURNISHED', 'Whitefield', 'Bengaluru', 'Karnataka', '560066', [3, 14, 6], 'seller2', 'agent2', 'APPROVED', LUX],
  ['Two-bedroom flat with evening light', 'Apartment', 'RENT', 52000, 1180, 2, 2, 'FURNISHED', 'Indiranagar', 'Bengaluru', 'Karnataka', '560038', [7, 6], 'seller2', 'agent2', 'APPROVED', HOME],
  ['Colonial-style villa with pool deck', 'Villa', 'SALE', 54000000, 4600, 5, 5, 'FURNISHED', 'Assagao', 'Goa', 'Goa', '403507', [4, 11, 14], 'seller', 'agent', 'APPROVED', LUX],
  ['Compact flat in a new tower', 'Apartment', 'SALE', 11800000, 890, 2, 2, 'UNFURNISHED', 'Baner', 'Pune', 'Maharashtra', '411045', [5, 7], 'seller', 'agent', 'APPROVED', HOME],
  ['Open-plan office floor, ready to move in', 'Office Space', 'RENT', 185000, 3200, 0, 2, 'SEMI_FURNISHED', 'Andheri East', 'Mumbai', 'Maharashtra', '400069', [12], 'seller', 'agent', 'APPROVED', ['Power backup', 'Lift', 'Cafeteria', '24x7 security']],
  ['Studio-style flat for one or two', 'Apartment', 'RENT', 28000, 540, 1, 1, 'FURNISHED', 'Viman Nagar', 'Pune', 'Maharashtra', '411014', [6, 7], 'seller2', null, 'APPROVED', HOME],
  ['Architect-designed corner villa', 'Villa', 'SALE', 41000000, 3900, 4, 4, 'UNFURNISHED', 'Sarjapur Road', 'Bengaluru', 'Karnataka', '560035', [9, 8], 'seller2', 'agent2', 'APPROVED', LUX],
  ['Open farmland close to the highway', 'Plot', 'SALE', 9500000, 21780, 0, 0, 'UNFURNISHED', 'Mulshi', 'Pune', 'Maharashtra', '412108', [13], 'seller', null, 'PENDING', ['Road access', 'Water connection']],
  ['Hillside chalet with stone chimney', 'Independent House', 'SALE', 28500000, 2800, 3, 3, 'FURNISHED', 'Lonavala', 'Pune', 'Maharashtra', '410401', [10, 11], 'seller', null, 'PENDING', ['Private garden', 'Covered parking', 'Fireplace']],
  ['Garden-facing flat with a study', 'Apartment', 'RENT', 64000, 1450, 3, 2, 'SEMI_FURNISHED', 'Kothrud', 'Pune', 'Maharashtra', '411038', [14, 6], 'seller', 'agent', 'APPROVED', HOME],
  ['Lakeside house to let', 'Independent House', 'RENT', 98000, 2600, 4, 3, 'FURNISHED', 'Pashan', 'Pune', 'Maharashtra', '411021', [10, 11], 'seller', 'agent', 'APPROVED', LUX],
  ['Two-bedroom flat by the metro', 'Apartment', 'SALE', 14200000, 1050, 2, 2, 'SEMI_FURNISHED', 'Wakad', 'Pune', 'Maharashtra', '411057', [7, 5], 'seller', 'agent', 'APPROVED', HOME],
  ['Corner flat with city view', 'Apartment', 'SALE', 16800000, 1210, 3, 2, 'UNFURNISHED', 'Kharadi', 'Pune', 'Maharashtra', '411014', [11, 5], 'seller2', 'agent', 'APPROVED', HOME],
  ['Bright living spaces above the bay', 'Apartment', 'RENT', 145000, 2100, 3, 3, 'FURNISHED', 'Worli', 'Mumbai', 'Maharashtra', '400018', [11, 14], 'seller', 'agent', 'REJECTED', HOME],
];

async function main() {
  if (!password) throw new Error('Set SEED_PASSWORD in backend/.env first');
  if (env.nodeEnv === 'production') throw new Error('Refusing to seed a production database');
  await connectDb(env.mongoUri);

  if (process.argv.includes('--reset')) {
    const urls = await PropertyImage.distinct('url');
    const stored = await Document.distinct('storedName');
    await Promise.all(stored.map((name) => fs.unlink(path.join(PRIVATE_DIR, path.basename(name))).catch(() => {})));
    await Promise.all(urls.map((u) => fs.unlink(path.join(UPLOAD_DIR, path.basename(u))).catch(() => {})));
    await mongoose.connection.dropDatabase();
  } else if (await User.exists({})) {
    throw new Error('The database already has users. Run `npm run seed -- --reset` to erase it and start over');
  }
  await Promise.all(Object.values(mongoose.models).map((m) => m.init().then(() => m.syncIndexes())));
  await ensureRoles();

  const u = {};
  for (const [i, [key, name, role, profile]] of PEOPLE.entries()) {
    const created = await userService.create({ name, role, profile, password, email: `${key}@estatepro.test`, phone: `+91 90000 0000${i}` });
    u[key] = created.id;
  }
  const cat = {};
  for (const [name, icon, isResidential] of CATEGORIES) cat[name] = (await PropertyCategory.create({ name, icon, isResidential })).id;

  const p = [];
  for (const [i, row] of LISTINGS.entries()) {
    const [title, category, listingType, price, areaSqft, bedrooms, bathrooms, furnishing, locality, city, state, pincode, images, owner, agent, approvalStatus, amenities] = row;
    const property = await Property.create({
      title, category: cat[category], listingType, price, areaSqft, bedrooms, bathrooms, furnishing, amenities, approvalStatus,
      description: `${title} in ${locality}, ${city}. The property measures ${areaSqft.toLocaleString('en-IN')} sq ft, has clear documentation and is close to schools, shops and main roads. Site visits are available on request.`,
      address: { line: `${12 + i * 7}, 4th Cross Road`, locality, city, state, pincode },
      highlights: [{ label: 'Facing', value: i % 2 ? 'North' : 'East' }, { label: 'Ownership', value: 'Freehold' }],
      rejectionReason: approvalStatus === 'REJECTED' ? 'Photos do not match the described address. Please upload photos of this unit.' : '',
      owner: u[owner], agent: agent ? u[agent] : undefined, views: approvalStatus === 'APPROVED' ? 40 + ((i * 53) % 190) : 0,
    });
    for (const [n, image] of images.entries()) {
      const file = `seed-${property.id}-${n}.jpg`;
      await fs.copyFile(path.join(__dirname, 'seed-images', `${String(image).padStart(2, '0')}.jpg`), path.join(UPLOAD_DIR, file));
      await files.save(UPLOAD_DIR, file);
      await PropertyImage.create({ property: property.id, url: `/uploads/${file}`, isCover: n === 0, uploadedBy: u[owner] });
    }
    p.push(property);
  }

  // property index, buyer, stage, age in days, message
  const LEADS = [
    [0, 'buyer', 'SITE_VISIT', 12, 'Is the terrace shared? I would like to visit this week.'],
    [5, 'buyer', 'CONTACTED', 6, 'Can you share the floor plan and maintenance charges?'],
    [1, 'buyer3', 'NEGOTIATION', 34, 'Interested. Is there any room on the price?'],
    [4, 'buyer3', 'CONVERTED', 71, 'Looking for a holiday home, ready to move quickly.'],
    [3, 'buyer2', 'QUALIFIED', 9, 'Is the flat available from the first of next month?'],
    [2, 'buyer2', 'NEW', 1, 'Please send more details about this house.'],
    [7, 'buyer2', 'NEW', 2, 'Are pets allowed in the building?'],
    [8, 'buyer3', 'LOST', 98, 'What is the builder name and year of construction?'],
    [6, 'buyer3', 'CONTACTED', 45, 'Does the rent include common area maintenance?'],
    [0, 'buyer3', 'QUALIFIED', 64, 'Is bank finance approved for this project?'],
    [2, 'buyer', 'CONTACTED', 38, 'Is the garden included in the title?'],
  ];
  const leads = [];
  for (const [i, buyer, stage, age, message] of LEADS) {
    const at = new Date(Date.now() - age * DAY);
    leads.push(await Lead.create({
      property: p[i].id, buyer: u[buyer], owner: p[i].owner, agent: p[i].agent, message, stage, createdAt: at,
      lostReason: stage === 'LOST' ? 'Bought another property' : '',
      history: [{ stage: 'NEW', by: u[buyer], at }, ...(stage === 'NEW' ? [] : [{ stage, by: p[i].agent, at: new Date(+at + DAY / 2) }])],
    }));
  }
  const followUp = (lead, type, notes, dueAt, completedAt) => FollowUp.create({ lead: lead.id, agent: lead.agent, type, notes, dueAt, completedAt });
  await followUp(leads[0], 'CALL', 'Confirmed budget and shared the brochure.');
  await followUp(leads[0], 'CALL', 'Call after the visit for feedback.', daysFromNow(3, 17));
  await followUp(leads[1], 'EMAIL', 'Send floor plan and maintenance breakdown.', daysFromNow(-1, 10));
  await followUp(leads[2], 'MEETING', 'Discuss the revised offer with the owner.', daysFromNow(1, 15));
  await followUp(leads[4], 'CALL', 'Check move-in date and deposit.', daysFromNow(2, 12));

  const party = (l) => ({ property: l.property, lead: l.id, buyer: l.buyer, owner: l.owner, agent: l.agent });
  await SiteVisit.create({ ...party(leads[0]), scheduledAt: daysFromNow(2, 11), status: 'CONFIRMED', buyerNote: 'Coming with family.' });
  await SiteVisit.create({ ...party(leads[1]), scheduledAt: daysFromNow(4, 16), status: 'REQUESTED', buyerNote: 'Evening works best.' });
  await SiteVisit.create({ ...party(leads[2]), scheduledAt: daysFromNow(-20, 11), status: 'COMPLETED' });
  await SiteVisit.create({ ...party(leads[3]), scheduledAt: daysFromNow(-60, 11), status: 'COMPLETED' });

  await Booking.create({ ...party(leads[2]), reference: 'BK-DEMO0001', offerAmount: 59000000, note: 'Subject to loan approval.' });
  await Booking.create({ ...party(leads[3]), reference: 'BK-DEMO0002', offerAmount: 53500000, status: 'CONFIRMED', reviewedBy: u.admin, confirmedAt: new Date(Date.now() - 40 * DAY) });
  await Property.updateOne({ _id: p[4].id }, { availability: 'SOLD' });
  const sale = await Booking.findOne({ reference: 'BK-DEMO0002' }).populate('property agent');
  const settled = async (invoice, paidOn, method) => {
    await Payment.create({ reference: await Counter.next('PAY'), invoice: invoice.id, ...billing.partiesOf(invoice), amount: invoice.total, method, transactionRef: 'DEMO', paidOn, recordedBy: invoice.buyer, verifiedBy: invoice.owner, status: 'VERIFIED' });
    await Invoice.updateOne({ _id: invoice.id }, { status: 'PAID', paidAt: paidOn, ...(invoice.type === 'BOOKING' && { dueDate: new Date(+paidOn + 5 * DAY) }) });
  };
  await settled(await billing.ensureBookingInvoice(sale), new Date(Date.now() - 45 * DAY), 'BANK_TRANSFER');
  await billing.earnCommission(sale);

  // Two running tenancies: rent paid up to the latest invoice, which is left to pay.
  const homes = LISTINGS.map((row, i) => [row[0], p[i]]).filter(([title]) => ['Garden-facing flat with a study', 'Lakeside house to let'].includes(title)).map(([, home]) => home);
  const rentals = [];
  for (const [i, [home, buyer, monthsAgo]] of [[homes[0], 'buyer', 5], [homes[1], 'buyer2', 3]].entries()) {
    const startDate = addMonths(new Date(new Date().toISOString().slice(0, 10)), -monthsAgo);
    startDate.setUTCDate(i ? 3 : 1);
    const booked = new Date(+startDate - 14 * DAY);
    const base = { property: home.id, buyer: u[buyer], owner: home.owner, agent: home.agent };
    const lead = await Lead.create({ ...base, message: 'Looking for a long let for my family.', stage: 'CONVERTED', createdAt: booked, history: [{ stage: 'NEW', by: u[buyer], at: booked }, { stage: 'CONVERTED', by: home.owner, at: startDate }] });
    const made = await Booking.create({ ...base, lead: lead.id, reference: `BK-DEMO000${i + 3}`, offerAmount: home.price, status: 'CONFIRMED', reviewedBy: home.owner, confirmedAt: startDate, createdAt: booked });
    const booking = await Booking.findById(made.id).populate('property agent');
    await settled(await billing.ensureBookingInvoice(booking), booked, 'BANK_TRANSFER');
    await billing.earnCommission(booking);
    const tenant = await Tenant.create({ user: u[buyer], owner: home.owner, occupants: 3 - i, occupation: i ? 'Architect' : 'Software engineer', emergencyName: i ? 'Joseph Thomas' : 'Nisha Shah', emergencyPhone: '+91 90000 01234' });
    const rental = await Rental.create({ ...base, reference: await Counter.next('RNT'), booking: booking.id, tenant: tenant.id, startDate, termMonths: 11, endDate: new Date(+addMonths(startDate, 11) - DAY), monthlyRent: home.price, deposit: home.price * 2, terms: 'No structural changes. Two months of notice on either side.' });
    await Property.updateOne({ _id: home.id }, { availability: 'RENTED' });
    await billing.raiseRentInvoices(rental);
    const rent = await Invoice.find({ rental: rental.id }).sort('month');
    for (const invoice of rent.slice(0, -1)) await settled(invoice, new Date(+invoice.dueDate + DAY), i ? 'CHEQUE' : 'UPI');
    if (i) await Payment.create({ reference: await Counter.next('PAY'), invoice: rent.at(-1).id, ...billing.partiesOf(rental), amount: rental.monthlyRent, method: 'UPI', transactionRef: 'UPI-338271', paidOn: new Date(), recordedBy: u[buyer] });
    rentals.push(rental);
  }
  // Mongoose never changes createdAt, so the history is backdated through the driver.
  for (const invoice of await Invoice.find()) {
    await Invoice.collection.updateOne({ _id: invoice._id }, { $set: { createdAt: new Date(Math.min(Date.now(), +invoice.dueDate - 7 * DAY)) } });
  }

  const fix = async (rental, title, description, category, priority, status) => MaintenanceRequest.create({ reference: await Counter.next('MNT'), rental: rental.id, ...billing.partiesOf(rental), title, description, category, priority, status, updates: [{ status: 'OPEN', by: rental.buyer }, ...(status === 'OPEN' ? [] : [{ status, note: 'Technician visit arranged.', by: rental.agent }])] });
  await fix(rentals[0], 'Kitchen tap is leaking', 'The tap drips through the night and the cabinet below is damp.', 'PLUMBING', 'HIGH', 'OPEN');
  await fix(rentals[1], 'Geyser trips the switch', 'The main switch trips whenever the geyser is on for ten minutes.', 'ELECTRICAL', 'MEDIUM', 'IN_PROGRESS');
  await fix(rentals[0], 'Balcony door handle loose', 'The handle came off once and has been pushed back in.', 'STRUCTURAL', 'LOW', 'RESOLVED');
  const review = (property, buyer, rating, agentRating, comment) => Review.create({ property: property.id, buyer: u[buyer], owner: property.owner, agent: property.agent, rating, agentRating, comment });
  await review(p[4], 'buyer3', 5, 5, 'Exactly as shown in the photos, and the paperwork was explained at every step.');
  await review(p[1], 'buyer3', 4, 4, 'Beautiful light and a good layout. The access road is narrow at busy times.');
  await BuyerProfile.updateOne({ user: u.buyer }, { wishlist: [p[0].id, p[5].id, p[8].id] });

  const note = (user, title, message, link, icon) => Notification.create({ user: u[user], title, message, link, icon });
  await note('admin', 'Listing awaiting approval', p[9].title, `properties/${p[9].id}`, 'fa-house-circle-check');
  await note('admin', 'New lead needs an agent', `Sara Thomas is interested in ${p[7].title}`, `leads/${leads[6].id}`, 'fa-user-plus');
  await note('admin', 'New booking request', `BK-DEMO0001 · ${p[1].title}`, 'bookings', 'fa-file-signature');
  await note('agent', 'Site visit requested', `Vikram Shah wants to see ${p[5].title}`, 'site-visits', 'fa-calendar-plus');
  await note('agent2', 'New lead assigned to you', `Sara Thomas is interested in ${p[2].title}`, `leads/${leads[5].id}`, 'fa-user-plus');
  await note('seller', 'Listing rejected', p[p.length - 1].title, `properties/${p[p.length - 1].id}`, 'fa-circle-xmark');
  await note('seller', 'New booking request', `BK-DEMO0001 · ${p[1].title}`, 'bookings', 'fa-file-signature');
  await note('buyer', 'Site visit confirmed', p[0].title, 'site-visits', 'fa-calendar-check');

  console.log(`Seeded ${PEOPLE.length} users, ${p.length} properties and ${leads.length} leads.`);
  console.log(`Sign in as admin@, agent@, seller@ or buyer@estatepro.test with SEED_PASSWORD from backend/.env`);
}

main().catch((err) => { console.error(err.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
