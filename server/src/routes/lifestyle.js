import express from 'express';
import { dataStore } from '../services/dataStore.js';
import { computeBudgetInsights, getMonthKey, matchItemToSales } from '../utils/budgetEngine.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const [configs, items, saleEvents] = await Promise.all([
      dataStore.list('budgetConfig'),
      dataStore.list('wishlistItems', {}, { pinned: -1, createdAt: -1 }),
      dataStore.list('saleEvents'),
    ]);

    const config = configs[0] || {};
    const budgetInsights = computeBudgetInsights(config, items, saleEvents);

    const enrichedItems = items.map((item) => ({
      ...item,
      matchedSales: matchItemToSales(item, saleEvents).map((s) => ({
        _id: s._id,
        title: s.title,
        brandOrMarketplace: s.brandOrMarketplace,
        startDate: s.startDate,
        endDate: s.endDate,
        expectedDiscountText: s.expectedDiscountText,
        status: s.status,
      })),
    }));

    res.json({ items: enrichedItems, budgetInsights });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, price } = req.body;
    if (!name?.trim() || Number.isNaN(Number(price)) || Number(price) < 0) {
      return res.status(400).json({ error: 'Item name and valid price are required.' });
    }
    const status = req.body.status || 'wishlist';
    const currentMonth = getMonthKey();
    const created = await dataStore.create('wishlistItems', {
      name: name.trim(),
      brand: req.body.brand || '',
      marketplace: req.body.marketplace || '',
      price: Number(price),
      targetSalePrice:
        req.body.targetSalePrice !== undefined && req.body.targetSalePrice !== '' && req.body.targetSalePrice !== null
          ? Number(req.body.targetSalePrice)
          : null,
      category: req.body.category || 'Other',
      priority: req.body.priority || 'want',
      status,
      plannedMonth: req.body.plannedMonth || (status === 'planned' || status === 'purchased' ? currentMonth : ''),
      purchasedAt: status === 'purchased' ? req.body.purchasedAt || new Date().toISOString() : null,
      purchasedAmount:
        status === 'purchased'
          ? Number(req.body.purchasedAmount ?? price)
          : null,
      url: req.body.url || '',
      notes: req.body.notes || '',
      pinned: Boolean(req.body.pinned),
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const existing = await dataStore.findById('wishlistItems', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Wishlist item not found.' });

    const updates = { ...req.body };
    const currentMonth = getMonthKey();
    if (updates.status === 'planned' && !updates.plannedMonth && !existing.plannedMonth) {
      updates.plannedMonth = currentMonth;
    }
    if (updates.status === 'purchased') {
      if (!updates.purchasedAt && !existing.purchasedAt) {
        updates.purchasedAt = new Date().toISOString();
      }
      if (!updates.plannedMonth && !existing.plannedMonth) {
        updates.plannedMonth = currentMonth;
      }
      if (updates.purchasedAmount === undefined && existing.purchasedAmount == null) {
        updates.purchasedAmount = updates.price ?? existing.price;
      }
    }

    const updated = await dataStore.updateById('wishlistItems', req.params.id, updates);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await dataStore.deleteById('wishlistItems', req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Wishlist item not found.' });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
