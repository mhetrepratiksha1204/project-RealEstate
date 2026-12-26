const DAY = 24 * 60 * 60 * 1000;
const TZ = process.env.REPORT_TIMEZONE || 'Asia/Kolkata';

/** Calendar months in UTC; the 31st falls back to the last day of shorter months. */
function addMonths(date, count) {
  const d = new Date(date);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + count, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d.getUTCDate(), lastDay));
  return target;
}

/** "2026-12" in the reporting time zone. */
const monthKey = (date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit' }).format(date).slice(0, 7);

/** Totals per calendar month from `from` to `to`, with zeroes for quiet months. */
async function monthly(Model, match, dateField, { from, to = new Date(), value = 1 } = {}) {
  const start = from || addMonths(new Date(`${monthKey(to)}-01`), -5);
  const keys = [];
  for (let m = new Date(`${monthKey(start)}-01`); m.toISOString().slice(0, 7) <= monthKey(to); m = addMonths(m, 1)) keys.push(m.toISOString().slice(0, 7));
  // Without an exact `from`, start a day early and let the month keys drop the excess.
  const since = from || new Date(start.getTime() - DAY);
  const rows = await Model.aggregate([
    { $match: { ...match, [dateField]: { $gte: since, $lte: to } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: `$${dateField}`, timezone: TZ } }, total: { $sum: value } } },
  ]);
  return keys.map((month) => ({ month, total: (rows.find((r) => r._id === month) || { total: 0 }).total }));
}

module.exports = { DAY, addMonths, monthly };
