import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { ensureInitialData } from '../seed/defaultData.js';

async function runSeed() {
  await connectDatabase();
  await ensureInitialData();
  console.log('[seed] Initial database records verified/created.');
  await disconnectDatabase();
}

runSeed().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
