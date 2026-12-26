const env = require('./config/env');
const connectDb = require('./config/db');
const ensureRoles = require('./config/bootstrap');
const { startJobs } = require('./services/jobs');
const app = require('./app');

(async () => {
  await connectDb(env.mongoUri);
  await ensureRoles();
  startJobs();
  app.listen(env.port, () => console.log(`EstatePro API listening on http://localhost:${env.port}`));
})().catch((err) => {
  console.error('API failed to start:', err.message);
  process.exit(1);
});
