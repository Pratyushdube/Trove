import express from 'express';
import { dataStore } from '../services/dataStore.js';
import { computeBudgetInsights, normalizeBudgetConfig } from '../utils/budgetEngine.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const [configs, wishlistItems, saleEvents] = await Promise.all([
      dataStore.list('budgetConfig'),
      dataStore.list('wishlistItems'),
      dataStore.list('saleEvents'),
    ]);
    const config = normalizeBudgetConfig(configs[0] || {});
    const insights = computeBudgetInsights(config, wishlistItems, saleEvents);
    res.json({ config, insights });
  } catch (err) {
    next(err);
  }
});

router.put('/', async (req, res, next) => {
  try {
    const normalized = normalizeBudgetConfig(req.body);
    const saved = await dataStore.upsertOne('budgetConfig', { configKey: 'primary' }, {
      configKey: 'primary',
      ...normalized,
    });
    const [wishlistItems, saleEvents] = await Promise.all([
      dataStore.list('wishlistItems'),
      dataStore.list('saleEvents'),
    ]);
    const insights = computeBudgetInsights(saved, wishlistItems, saleEvents);
    res.json({ config: saved, insights });
  } catch (err) {
    next(err);
  }
});

router.post('/simulate', async (req, res, next) => {
  try {
    const [wishlistItems, saleEvents] = await Promise.all([
      dataStore.list('wishlistItems'),
      dataStore.list('saleEvents'),
    ]);
    const candidateConfig = normalizeBudgetConfig(req.body);
    const insights = computeBudgetInsights(candidateConfig, wishlistItems, saleEvents);
    res.json({ config: candidateConfig, insights });
  } catch (err) {
    next(err);
  }
});

export default router;
