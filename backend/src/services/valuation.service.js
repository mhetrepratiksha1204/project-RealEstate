const Property = require('../models/Property');

const MIN_COMPARABLES = 3;
const quantile = (sorted, q) => {
  const at = (sorted.length - 1) * q;
  const low = Math.floor(at);
  return sorted[low] + ((sorted[low + 1] ?? sorted[low]) - sorted[low]) * (at - low);
};

/**
 * Estimates a price from approved listings of the same type: the median price per sq ft times the
 * area, with the middle half of comparables as the range. Widens from city to everywhere if needed.
 */
module.exports.estimate = async ({ category, city, listingType, areaSqft, bedrooms }) => {
  const base = { approvalStatus: 'APPROVED', category, listingType };
  const inCity = { ...base, 'address.city': new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
  const attempts = [
    ...(bedrooms ? [{ basis: 'CITY_AND_BEDROOMS', filter: { ...inCity, bedrooms } }] : []),
    { basis: 'CITY', filter: inCity },
    { basis: 'ALL_CITIES', filter: base },
  ];
  for (const { basis, filter } of attempts) {
    const found = await Property.find(filter).sort('-createdAt').limit(200).select('title price areaSqft bedrooms address listingType availability').populate('images');
    if (found.length < MIN_COMPARABLES) continue;
    const rates = found.map((p) => p.price / p.areaSqft).sort((a, b) => a - b);
    const price = (q) => Math.round(quantile(rates, q) * areaSqft);
    const closest = [...found].sort((a, b) => Math.abs(a.areaSqft - areaSqft) - Math.abs(b.areaSqft - areaSqft)).slice(0, 5);
    return { basis, count: found.length, low: price(0.25), estimate: price(0.5), high: price(0.75), ratePerSqft: Math.round(quantile(rates, 0.5) * 100) / 100, comparables: closest };
  }
  return { basis: 'NOT_ENOUGH_DATA', count: 0, comparables: [] };
};
