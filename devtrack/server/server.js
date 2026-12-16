// Entry point: connect to MongoDB first, then start listening.
const app = require('./app');
const config = require('./config/env');
const connectDB = require('./config/db');

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

async function start() {
  try {
    await connectDB();
    app.listen(config.port, () => console.log(`DevTrack API running on http://localhost:${config.port}`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
