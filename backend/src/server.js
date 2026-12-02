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
    await closePool();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
