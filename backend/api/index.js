// Vercel's entry point. Vercel starts and stops copies of this on demand, so it connects on the
// first request and reuses that connection. Everywhere else, src/server.js is the entry point.
const SITE = 'https://project-real-estate-bice.vercel.app';
process.env.NODE_ENV = 'production';
process.env.STORAGE_DIR = process.env.STORAGE_DIR || '/tmp'; // the only folder Vercel lets us write to
process.env.TRUST_PROXY = process.env.TRUST_PROXY || '1';
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || SITE;

const { waitUntil } = require('@vercel/functions');
const JOB_INTERVAL = 5 * 60 * 1000;
let ready;
let lastJobs = 0;

async function start() {
  const env = require('../src/config/env');
  await require('../src/config/db')(env.mongoUri);
  await require('../src/config/bootstrap')();
  return { app: require('../src/app'), runJobs: require('../src/services/jobs').runJobs };
}

/** Explains a start-up failure in a form the website can show. */
function refuse(req, res, err) {
  console.error('API failed to start:', err);
  const message = err.message.startsWith('Invalid configuration') ? err.message : 'The API cannot reach its database. Check MONGODB_URI and the database network access list';
  res.setHeader('Access-Control-Allow-Origin', process.env.CLIENT_ORIGIN.split(',')[0]);
  res.setHeader('Access-Control-Allow-Headers', 'authorization,content-type');
  res.setHeader('Content-Type', 'application/json');
  res.statusCode = req.method === 'OPTIONS' ? 204 : 503;
  res.end(req.method === 'OPTIONS' ? undefined : JSON.stringify({ success: false, message }));
}

module.exports = async (req, res) => {
  let started;
  try {
    ready = ready || start();
    started = await ready;
  } catch (err) {
    ready = undefined; // try again on the next request
    return refuse(req, res, err);
  }
  // Nothing runs between requests here, so scheduled work piggybacks on them.
  if (Date.now() - lastJobs > JOB_INTERVAL) {
    lastJobs = Date.now();
    waitUntil(started.runJobs().catch((err) => console.error('Scheduled jobs failed:', err.message)));
  }
  return started.app(req, res);
};
