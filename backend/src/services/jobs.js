const Rental = require('../models/Rental');
const Invoice = require('../models/Invoice');
const FollowUp = require('../models/FollowUp');
const { DAY } = require('../utils/dates');
const { raiseRentInvoices } = require('./billing.service');
const { notify } = require('./notification.service');

/** Marks each match before notifying, so a record is announced once even if two runs overlap. */
async function announce(Model, filter, flag, send) {
  for (const { _id } of await Model.find({ ...filter, [flag]: null }).select('_id').limit(500)) {
    const claimed = await Model.findOneAndUpdate({ _id, ...filter, [flag]: null }, { [flag]: new Date() }, { returnDocument: 'after' });
    if (claimed) await send(claimed);
  }
}

/** Everything that happens because time has passed. Safe to run as often as you like. */
async function runJobs(now = new Date()) {
  for (const rental of await Rental.find({ status: 'ACTIVE' })) await raiseRentInvoices(rental, now);

  await announce(FollowUp, { completedAt: null, dueAt: { $ne: null, $lte: now } }, 'remindedAt', (f) =>
    notify(f.agent, { title: 'Follow-up due', message: f.notes, link: `leads/${f.lead}`, icon: 'fa-phone' }));

  await announce(Invoice, { status: 'DUE', dueDate: { $lt: now } }, 'overdueNotifiedAt', (i) =>
    notify([i.buyer, i.owner], { title: 'Invoice overdue', message: `${i.number} was due on ${i.dueDate.toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'UTC' })}`, link: `invoices/${i.id}`, icon: 'fa-triangle-exclamation' }));

  await announce(Rental, { status: 'ACTIVE', endDate: { $lt: new Date(now.getTime() + 30 * DAY) } }, 'expiryNotifiedAt', (r) =>
    notify([r.buyer, r.owner], { title: 'Rental agreement ending soon', message: `${r.reference} ends on ${r.endDate.toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'UTC' })}`, link: `rentals/${r.id}`, icon: 'fa-key' }));
}

/** Runs now and every five minutes; a slow run is never overlapped by the next. */
function startJobs() {
  const tick = async () => {
    try {
      await runJobs();
    } catch (err) {
      console.error('Scheduled jobs failed:', err.message);
    }
    setTimeout(tick, 5 * 60 * 1000).unref();
  };
  tick();
}

module.exports = { runJobs, startJobs };
