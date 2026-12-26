require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`);
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  // Proxies in front of the API. Without this, every visitor behind a host's proxy shares one rate limit.
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:4200').split(',').map((origin) => origin.trim().replace(/\/$/, '')),
};
