import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getStorageMode } from './services/dataStore.js';
import dashboardRouter from './routes/dashboard.js';
import financeRouter from './routes/finance.js';
import budgetRouter from './routes/budget.js';
import lifestyleRouter from './routes/lifestyle.js';
import careerRouter from './routes/career.js';
import calendarRouter from './routes/calendar.js';
import salesRouter from './routes/sales.js';
import vaultRouter from './routes/vault.js';
import searchRouter from './routes/search.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  const uploadsDir = path.resolve(__dirname, '../uploads');
  app.use('/uploads', express.static(uploadsDir));

  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      app: 'Trove Personal Vault',
      storageMode: getStorageMode(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/finance', financeRouter);
  app.use('/api/budget', budgetRouter);
  app.use('/api/lifestyle', lifestyleRouter);
  app.use('/api/career', careerRouter);
  app.use('/api/calendar', calendarRouter);
  app.use('/api/sales', salesRouter);
  app.use('/api/vault', vaultRouter);
  app.use('/api/search', searchRouter);

  // Serve compiled frontend when present (e.g., production deployment)
  const clientDist = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use((err, req, res, next) => {
    console.error('[Trove API Error]', err);
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}
