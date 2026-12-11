import { createHeraclesServer } from './app.ts';
import { openDatabase } from './db.ts';
import { loadDotEnv, loadServerConfig } from './env.ts';

loadDotEnv();
const config = loadServerConfig();
const db = await openDatabase(config);

const { server } = createHeraclesServer({ db, config });
const host = process.env.HOST || (config.isProduction ? '0.0.0.0' : '127.0.0.1');

server.listen(config.port, host, () => {
  console.log(
    `[HERACLES API] Listening on http://${host}:${config.port} (origin: ${config.appOrigin}, DB: ${db.engine} @ ${db.locationLabel})`,
  );
});

const shutdown = () => {
  server.close(() => {
    void db.close().finally(() => {
      process.exit(0);
    });
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
