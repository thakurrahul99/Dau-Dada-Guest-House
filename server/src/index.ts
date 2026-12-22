import { assertProdEnv, env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { ensureInitialData } from './seed/defaultData.js';
import { createApp } from './app.js';
import { startIdProofRetentionWorker } from './services/idProofRetention.js';

async function bootstrap() {
  assertProdEnv();
  await connectDatabase();
  await ensureInitialData();
  startIdProofRetentionWorker();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[server] Shri Dau Dada Guest House API listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
