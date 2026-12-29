const mongoose = require('mongoose');
const env = require('./config/env');
const connectDb = require('./config/db');
const ensureRoles = require('./config/bootstrap');
const { startJobs } = require('./services/jobs');
const app = require('./app');

const listen = () =>
  new Promise((resolve, reject) => {
    const server = app.listen(env.port, () => resolve(server));
    server.once('error', reject);
  });

/** Lets requests in progress finish before a deploy or restart replaces this process. */
function stopGracefully(server) {
  let stopping = false;
  const stop = (signal) => {
    if (stopping) return;
    stopping = true;
    console.log(`${signal} received, shutting down`);
    setTimeout(() => process.exit(1), 10_000).unref();
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    server.closeIdleConnections();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

async function start() {
  await connectDb(env.mongoUri);
  await ensureRoles();
  stopGracefully(await listen());
  startJobs();
  console.log(`REAL ESTATE API listening on http://localhost:${env.port}`);
}

start().catch((err) => {
  const reason = err.code === 'EADDRINUSE' ? `port ${env.port} is already in use. The API may already be running` : err.message;
  console.error('API failed to start:', reason);
  process.exit(1);
});
