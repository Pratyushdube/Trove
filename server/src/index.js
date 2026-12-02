import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { initDatabase } from './services/dataStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 5000);
const localFilePath = path.resolve(__dirname, '../data/trove-db.json');

async function start() {
  const dbResult = await initDatabase({ localFilePath });
  const app = createApp();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Trove API listening on http://localhost:${PORT} (storage: ${dbResult.mode})`);
    if (dbResult.warning) {
      console.log(`Note: MongoDB not reachable (${dbResult.warning}). Running with persistent local JSON vault.`);
    }
  });
}

start().catch((err) => {
  console.error('Failed to start Trove server:', err);
  process.exit(1);
});
