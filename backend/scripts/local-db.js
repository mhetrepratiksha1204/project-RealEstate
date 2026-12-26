// Runs a real mongod from npm, for machines without MongoDB installed.
// Data persists in backend/.data. Not needed if MONGODB_URI points at Atlas or a local install.
const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const dbPath = path.join(__dirname, '..', '.data');
fs.mkdirSync(dbPath, { recursive: true });

(async () => {
  console.log('Starting local MongoDB (the first run downloads the binary)...');
  const server = await MongoMemoryServer.create({
    instance: { port: 27017, dbPath, storageEngine: 'wiredTiger' },
  });
  console.log(`Local MongoDB ready at ${server.getUri()}  (Ctrl+C to stop)`);
  const stop = async () => {
    await server.stop({ doCleanup: false });
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
