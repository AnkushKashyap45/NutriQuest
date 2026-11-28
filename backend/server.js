const env = require('./config/env');
const { pool, testConnection } = require('./config/db');
const app = require('./app');

async function startServer() {
  const dbStatus = await testConnection();
  if (dbStatus.connected) {
    console.log(`[DB] Connected to MySQL database "${env.db.name}" at ${env.db.host}:${env.db.port}`);
  } else {
    console.warn(`[DB] Database not reachable yet (${dbStatus.error}). Server will still start for health checks.`);
  }

  const server = app.listen(env.port, () => {
    console.log(`[API] NutriQuest backend listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  function shutdown(signal) {
    console.log(`[API] Received ${signal}. Closing HTTP server and DB pool...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
