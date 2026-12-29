// npm run dev: starts the database, API and web app together. Parts already running are left alone.
const fs = require('fs');
const path = require('path');
const { ROOT, bin, run, isListening, waitFor } = require('./lib');

const PARTS = [
  { name: 'database', port: 27017, folder: 'backend', args: ['scripts/local-db.js'] },
  { name: 'api', port: 5000, folder: 'backend', args: [bin('backend', 'nodemon/bin/nodemon.js'), '--quiet', 'src/server.js'] },
  { name: 'web', port: 4200, folder: 'frontend', args: [bin('frontend', '@angular/cli/bin/ng.js'), 'serve'] },
];

async function main() {
  const env = path.join(ROOT, 'backend', '.env');
  if (!fs.existsSync(env)) throw new Error('backend/.env is missing. Copy backend/.env.example and fill it in');
  const hosted = !/^MONGODB_URI=.*(127\.0\.0\.1|localhost)/m.test(fs.readFileSync(env, 'utf8'));
  for (const part of PARTS) {
    if (part.name === 'database' && hosted) continue;
    if (await isListening(part.port)) {
      console.log(`[${part.name}] already running on port ${part.port}`);
      continue;
    }
    const { done } = run(part.name, part.folder, part.args);
    const stopped = done.then((code) => { throw new Error(`The ${part.name} stopped (code ${code}). See the messages above`); });
    stopped.catch((err) => { console.error(err.message); process.exitCode = 1; });
    await Promise.race([waitFor(part.port), stopped]);
  }
  console.log('\nREAL ESTATE is ready: http://localhost:4200   (Ctrl+C stops it)\n');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
