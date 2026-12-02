
const { env, validateRequiredEnv } = require('./config/env');
const { closePool } = require('./config/database');
const createApp = require('./app');

validateRequiredEnv();

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(
    `Store Rating API listening on port ${env.port} (${env.nodeEnv})`
  );
});

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down gracefully...`);

  server.close(async () => {
    try {
      await closePool();
      console.log('Database connection closed successfully.');
      process.exit(0);
    } catch (error) {
      console.error('Error during shutdown:', error);
      process.exit(1);
    }
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
