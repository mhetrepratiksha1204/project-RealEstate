const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { site, visitor, signIn, noProblems } = require('../support/browser');
const { ROOT } = require('../support/stack');

const WIDTHS = [1440, 1280, 768, 390];

/** Charts take a moment to follow a resize, so an overflow only counts if it stays. */
const fits = (page) =>
  page
    .waitForFunction(() => document.documentElement.scrollWidth <= window.innerWidth, null, { timeout: 2000 })
    .then(
      () => true,
      () => false,
    );

describe('pages for each role', { concurrency: true }, () => {
  for (const who of ['admin', 'agent', 'seller', 'buyer']) {
    test(`every ${who} page opens and fits every screen size`, async () => {
      const page = await signIn(who);
      const menu = await page.$$eval('.sidebar nav a', (links) => links.map((a) => a.getAttribute('href')));
      assert.ok(menu.length > 8, 'the menu is filled in');
      const failures = [];
      const check = async (address) => {
        await page.waitForLoadState('networkidle');
        if (await page.locator('.state[role=alert]').count()) failures.push(`${address} shows an error`);
        if (!(await page.locator('main h1').count())) failures.push(`${address} has no heading`);
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          if (!(await fits(page))) failures.push(`${address} overflows at ${width}px`);
        }
        await page.setViewportSize({ width: 1440, height: 900 });
      };
      for (const address of [...menu, `/${who}/profile`, `/${who}/notifications`]) {
        await page.goto(site.url + address);
        await check(address);
      }
      for (const list of who === 'agent' ? ['rentals', 'properties'] : ['rentals', 'invoices']) {
        await page.goto(`${site.url}/${who}/${list}`);
        await page.click('tbody a');
        await check(`${list} detail`);
      }
      await page.goto(`${site.url}/${who}/no-such-page`);
      await page.waitForSelector('h1:has-text("Page not found")');
      assert.deepEqual(failures, []);
      noProblems();
    });
  }
});

test('visitors see sign in, and a helpful page for a wrong address', async () => {
  const page = await visitor({ width: 390, height: 844 });
  await page.goto(`${site.url}/no-such-page`);
  await page.click('text=Go to sign in');
  await page.waitForSelector('h1:has-text("Sign in")');
  noProblems();
});

test('the released site may call the API it is built for', () => {
  const read = (...file) => fs.readFileSync(path.join(ROOT, ...file), 'utf8');
  const api = read('frontend', 'src', 'environments', 'environment.prod.ts').match(/apiBase: '(https:\/\/[^'/]+)'/)?.[1];
  assert.ok(api, 'environment.prod.ts needs an https address without a trailing slash');
  const policy = JSON.parse(read('frontend', 'vercel.json')).headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value;
  for (const rule of ['connect-src', 'img-src']) {
    assert.ok(
      policy
        .split(';')
        .find((part) => part.trim().startsWith(rule))
        .includes(api),
      `${rule} in vercel.json must allow ${api}`,
    );
  }
});
