const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { site, signIn, noProblems } = require('../support/browser');
const { ROOT } = require('../support/stack');

const PHOTO = path.join(ROOT, 'backend', 'scripts', 'seed-images', '09.jpg');

test('a home is booked, let, looked after and vacated', async (t) => {
  const [buyer, admin] = await Promise.all([signIn('buyer3'), signIn('admin')]);
  let title;
  let url;
  await t.test('rental booking paid and confirmed', async () => {
    await buyer.goto(site.url + '/buyer/marketplace?listingType=RENT');
    await buyer.waitForSelector('.property-card');
    const cards = buyer.locator('.property-card');
    for (let i = 0; i < (await cards.count()); i++) {
      const h = await cards.nth(i).locator('h3 a');
      title = (await h.innerText()).trim();
      await h.click();
      await buyer.waitForSelector('h1');
      await buyer.waitForTimeout(400);
      if (await buyer.locator('text=Request booking').count()) break;
      await buyer.goBack();
      await buyer.waitForSelector('.property-card');
      title = null;
    }
    assert(title, 'a rentable listing');
    await buyer.click('text=Request booking');
    const rent = await buyer.inputValue('#r-offer').catch(() => '');
    if (!rent) await buyer.fill('#r-offer', '30000');
    await buyer.click('text=Send request');
    await buyer.waitForSelector('text=Booking requested');
    await admin.goto(site.url + '/admin/bookings?status=REQUESTED');
    const row = admin.locator(`tr:has-text("${title}")`);
    await row.locator('button:has-text("Approve")').click();
    await admin.waitForSelector('text=Security deposit');
    await admin.click('.swal2-confirm');
    await admin.waitForSelector('text=Booking approved');
    await buyer.goto(site.url + '/buyer/bookings');
    await buyer.click('text=Pay now');
    await buyer.click('text=Record my payment');
    await buyer.click('form button:has-text("Record payment")');
    await buyer.waitForSelector('text=waiting for the owner');
    await admin.goto(site.url + '/admin/payments?status=PENDING');
    await admin.locator(`tr:has-text("${title}") button:has-text("Verify")`).click();
    await admin.click('.swal2-confirm');
    await admin.waitForSelector('text=Payment verified');
    await admin.goto(site.url + '/admin/bookings?status=APPROVED');
    await admin.locator(`tr:has-text("${title}") button:has-text("Confirm")`).click();
    await admin.click('.swal2-confirm');
    await admin.waitForSelector('text=Booking confirmed');
  });
  await t.test('agreement created and renewed', async () => {
    await admin.goto(site.url + '/admin/rentals');
    await admin.click(`.tasks a:has-text("${title}")`);
    await admin.waitForSelector('#n-term');
    await admin.fill('#n-term', '0');
    await admin.click('button:has-text("Create agreement")');
    await admin.waitForSelector('.is-invalid');
    await admin.fill('#n-term', '6');
    await admin.fill('#n-em', 'Test Contact');
    await admin.fill('#n-ep', '9876501234');
    await admin.click('button:has-text("Create agreement")');
    await admin.waitForURL(/rentals\/[0-9a-f]{24}/);
    url = admin.url();
    await admin.click('.page-actions >> text=Renew');
    await admin.fill('#w-m', '3');
    await admin.click('form button:has-text("Renew")');
    await admin.waitForSelector('text=9 months');
  });
  await t.test('maintenance raised and worked', async () => {
    await buyer.goto(site.url + '/buyer/rentals');
    await buyer.click('td >> text=Open');
    await buyer.click('text=Report a problem');
    await buyer.waitForSelector('#m-title');
    await buyer.fill('#m-title', 'Kitchen tap leaks');
    await buyer.fill('#m-desc', 'Water drips all night under the sink.');
    await buyer.click('text=Send request');
    await buyer.waitForSelector('td:has-text("Kitchen tap leaks")');
    await admin.goto(site.url + '/admin/maintenance?status=OPEN');
    await admin.locator('tr:has-text("Kitchen tap leaks") button').first().click();
    await admin.fill('#m-note', 'Plumber booked');
    await admin.click('text=Start work');
    await admin.waitForSelector('text=Request updated');
    await buyer.goto(site.url + '/buyer/maintenance');
    await buyer.click('tr:has-text("Kitchen tap leaks") button');
    await buyer.waitForSelector('text=Plumber booked');
  });
  await t.test('document upload, download, delete', async () => {
    await buyer.goto(site.url + '/buyer/documents');
    await buyer.click('text=Upload document');
    await buyer.click('form button:has-text("Upload")');
    await buyer.waitForSelector('text=Choose a file');
    await buyer.setInputFiles('#d-file', PHOTO);
    await buyer.fill('#d-title', 'Signed copy');
    await buyer.waitForSelector('#d-target option[value^=rental]', { state: 'attached' });
    await buyer.selectOption('#d-target', await buyer.locator('#d-target option[value^=rental]').first().getAttribute('value'));
    await buyer.check('.check input');
    await buyer.click('form button:has-text("Upload")');
    await buyer.waitForSelector('td:has-text("Signed copy")');
    const [dl] = await Promise.all([buyer.waitForEvent('download'), buyer.click('tr:has-text("Signed copy") >> text=Download')]);
    assert.equal(fs.statSync(await dl.path()).size, fs.statSync(PHOTO).size);
    await buyer.click('tr:has-text("Signed copy") >> text=Delete');
    await buyer.click('.swal2-confirm');
    await buyer.waitForSelector('text=Document deleted');
  });
  await t.test('review published, hidden by admin', async () => {
    await buyer.goto(site.url + '/buyer/reviews');
    await buyer.locator(`.rows li:has-text("${title}") button`).first().click();
    await buyer.fill('#v-c', 'Bright rooms and a helpful owner.');
    await buyer.click('text=Publish review');
    await buyer.waitForSelector('text=Choose a rating');
    await buyer.locator('.star-input').first().locator('label').nth(3).click();
    await buyer.click('text=Publish review');
    await buyer.waitForSelector('text=Review published');
    await admin.goto(site.url + '/admin/reviews');
    await admin.locator('li:has-text("Bright rooms") button').click();
    await admin.waitForSelector('text=Review hidden');
  });
  await t.test('report CSV and bad range', async () => {
    await admin.goto(site.url + '/admin/reports');
    await admin.waitForSelector('.stat');
    const [csv] = await Promise.all([admin.waitForEvent('download'), admin.click('text=Download CSV')]);
    const text = fs.readFileSync(await csv.path(), 'utf8');
    assert.match(text, /"Leads by stage","New","\d+"/);
    await admin.fill('#x-from', '2026-12-01');
    await admin.fill('#x-to', '2026-11-01');
    await admin.click('text=Apply');
    await admin.waitForSelector('text=The start date must be before the end date');
    admin.problems.length = 0; // the browser logs the refused request above
  });
  await t.test('valuation', async () => {
    await admin.goto(site.url + '/admin/valuation');
    await admin.selectOption('#y-cat', { label: 'Apartment' });
    await admin.fill('#y-city', 'Pune');
    await admin.fill('#y-area', '1200');
    await admin.click('text=Estimate price');
    await admin.waitForSelector('.valuation, .state h2:has-text("Too few")');
  });
  await t.test('commission paid, agreement ended', async () => {
    await admin.goto(site.url + '/admin/commissions');
    await admin.locator('button:has-text("Mark paid")').first().click();
    await admin.click('.swal2-confirm');
    await admin.waitForSelector('text=Commission marked as paid');
    await admin.goto(url);
    await admin.click('text=End agreement');
    await admin.fill('.swal2-textarea', 'Tenant is moving city');
    await admin.click('.swal2-confirm');
    await admin.waitForSelector('text=Tenant is moving city');
  });

  noProblems();
});
