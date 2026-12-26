const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const env = require('./config/env');
const { UPLOAD_DIR } = require('./middlewares/upload.middleware');
const { notFound, errorHandler } = require('./middlewares/error.middleware');

const app = express();

// The simple parser yields only strings, so `?city[$ne]=x` can't become a Mongo operator.
app.set('query parser', 'simple');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.clientOrigins }));
app.use(express.json({ limit: '200kb' }));
if (env.nodeEnv === 'development') app.use(morgan('dev'));

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', index: false }));
app.use('/api', require('./routes'));
app.use(notFound);
app.use(errorHandler);

module.exports = app;
