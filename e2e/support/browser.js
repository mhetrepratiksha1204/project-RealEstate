const { before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { startStack, PASSWORD } = require('./stack');

const site = { url: '' };
const pages = [];
let browser;
let stack;

async function launch() {
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel });
    } catch { /* not installed; try the next one */ }
  }
  throw new Error('Browser tests need Google Chrome or Microsoft Edge');
}

before(async () => {
  browser = await launch();
  stack = await startStack();
  site.url = stack.url;
}, { timeout: 60_000 });

after(async () => {
  await browser?.close();
  await stack?.stop();
});

/** A separate browser profile. Script errors, blocked content and failed requests are collected. */
async function visitor(viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.problems = [];
  page.on('console', (m) => m.type() === 'error' && page.problems.push(m.text().slice(0, 300)));
  page.on('pageerror', (e) => page.problems.push(e.message.slice(0, 300)));
  pages.push(page);
  return page;
}

async function signIn(who, viewport) {
  const page = await visitor(viewport);
  await page.goto(`${site.url}/auth/login`);
  await page.fill('#email', `${who}@estatepro.test`);
  await page.fill('#password', PASSWORD);
  await page.click('button.btn-primary');
  await page.waitForURL(/dashboard/);
  return page;
}

const noProblems = () => assert.deepEqual(pages.flatMap((p) => p.problems), []);

/** Value for a datetime input, some hours from now. */
const hoursFromNow = (hours) => {
  const date = new Date(Date.now() + hours * 3600e3);
  return new Date(date - date.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
};

module.exports = { site, visitor, signIn, noProblems, hoursFromNow };
