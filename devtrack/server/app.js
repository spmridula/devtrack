// Builds the Express app. Kept separate from server.js so tests can import it
// without opening a port or connecting to MongoDB.
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const config = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: config.clientOrigin }));
app.use(express.json({ limit: '100kb' }));
if (config.nodeEnv !== 'test') app.use(morgan('dev'));

app.get('/', (req, res) => res.json({ success: true, data: { name: 'DevTrack API', health: '/api/health' } }));
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
