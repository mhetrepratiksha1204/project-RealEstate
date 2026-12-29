const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
require('dotenv').config({ path: path.join(ROOT, '.env'), quiet: true });

const { env } = process;
const production = env.NODE_ENV === 'production';

/** Forgives what goes wrong when pasting into a host's settings page: quotes, spaces and a missing database name. */
const tidyUri = (uri = '') =>
  uri.trim().replace(/^["']|["']$/g, '').trim().replace(/^(mongodb(?:\+srv)?:\/\/[^/?]+)\/?(?=\?|$)/, '$1/estatepro');
const mongoUri = tidyUri(env.MONGODB_URI);

const problems = [
  !mongoUri && 'MONGODB_URI is missing',
  !env.JWT_SECRET && 'JWT_SECRET is missing',
  production && env.JWT_SECRET && env.JWT_SECRET.length < 32 && 'JWT_SECRET must be at least 32 characters in production',
  production && !env.CLIENT_ORIGIN && 'CLIENT_ORIGIN is missing, so browsers could not call the API',
].filter(Boolean);
if (problems.length) throw new Error(`Invalid configuration: ${problems.join('; ')}. See .env.example`);

module.exports = {
  nodeEnv: env.NODE_ENV || 'development',
  port: Number(env.PORT) || 5000,
  mongoUri,
  jwtSecret: env.JWT_SECRET,
  jwtExpiresIn: env.JWT_EXPIRES_IN || '1d',
  // Uploaded files are kept in the database; this folder is a cache of them.
  storageDir: env.STORAGE_DIR || ROOT,
  // Proxies in front of the API. Without this, every visitor behind a host's proxy shares one rate limit.
  trustProxy: Number(env.TRUST_PROXY) || 0,
  // Render sits behind Cloudflare, whose varying proxies would otherwise be mistaken for visitors. Render sets RENDER itself.
  clientIpHeader: env.RENDER ? 'cf-connecting-ip' : '',
  clientOrigins: (env.CLIENT_ORIGIN || 'http://localhost:4200').split(',').map((origin) => origin.trim().replace(/\/$/, '')),
};
