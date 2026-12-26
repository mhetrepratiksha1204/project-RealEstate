// Starts everything a browser test needs on free ports: a throwaway MongoDB with demo data, the API,
// and the production build of the web app, served with the headers from vercel.json.
const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createRequire } = require('module');
const { promisify } = require('util');

const ROOT = path.join(__dirname, '..', '..');
const BACKEND = path.join(ROOT, 'backend');
const DIST = path.join(ROOT, 'frontend', 'dist', 'e2e');
const fromBackend = createRequire(path.join(BACKEND, 'package.json'));
const PASSWORD = 'E2e-password-1';

async function startStack() {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('Build the web app first: npm run build:e2e in frontend');
  // Reuse the database program that the API's own tests downloaded.
  process.env.MONGOMS_DOWNLOAD_DIR = path.join(BACKEND, 'node_modules', '.cache', 'mongodb-memory-server');
  const { MongoMemoryServer } = fromBackend('mongodb-memory-server');
  const express = fromBackend('express');
  const mongoose = fromBackend('mongoose');

  const cleanup = [];
  const stop = async () => {
    while (cleanup.length) await cleanup.pop()();
  };
  try {
    const storage = fs.mkdtempSync(path.join(os.tmpdir(), 'estatepro-e2e-'));
    cleanup.push(() => fs.rmSync(storage, { recursive: true, force: true }));
    const mongo = await MongoMemoryServer.create();
    cleanup.push(() => mongo.stop());

    Object.assign(process.env, {
      NODE_ENV: 'test',
      MONGODB_URI: mongo.getUri('estatepro'),
      JWT_SECRET: 'only-used-by-browser-tests-0123456789',
      STORAGE_DIR: storage,
      SEED_PASSWORD: PASSWORD,
    });
    // Must not block: this process also reads the database's log, and the database stalls if nobody does.
    await promisify(execFile)(process.execPath, ['scripts/seed.js'], { cwd: BACKEND, env: process.env });
    await mongoose.connect(process.env.MONGODB_URI);
    cleanup.push(() => mongoose.disconnect());

    const api = require(path.join(BACKEND, 'src', 'app.js'));
    const { headers } = JSON.parse(fs.readFileSync(path.join(ROOT, 'frontend', 'vercel.json'), 'utf8'));
    const site = express();
    site.use((req, res, next) => {
      if (/^\/(api|uploads)\//.test(req.path)) return api(req, res, next);
      headers[0].headers.forEach(({ key, value }) => res.set(key, value));
      return next();
    });
    site.use(express.static(DIST));
    site.get(/^\/[^.]*$/, (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
    const server = await new Promise((resolve) => {
      const listening = site.listen(0, '127.0.0.1', () => resolve(listening));
    });
    cleanup.push(() => {
      server.closeAllConnections();
      server.close();
    });
    return { url: `http://127.0.0.1:${server.address().port}`, stop };
  } catch (err) {
    await stop();
    throw err;
  }
}

module.exports = { startStack, PASSWORD, ROOT };
