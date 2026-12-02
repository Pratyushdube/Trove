import express from 'express';
import { dataStore } from '../services/dataStore.js';
import { matchItemToSales } from '../utils/budgetEngine.js';
import { extractSalesFromText } from '../utils/salesExtractor.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const [sales, wishlist] = await Promise.all([
      dataStore.list('saleEvents', {}, { startDate: 1 }),
      dataStore.list('wishlistItems'),
    ]);

    const activeWishlist = wishlist.filter((w) => w.status !== 'purchased' && w.status !== 'skipped');

    const enrichedSales = sales.map((sale) => {
      const matchedItems = activeWishlist.filter((item) => matchItemToSales(item, [sale]).length > 0);
      return {
        ...sale,
        matchedWishlistItems: matchedItems.map((m) => ({
          _id: m._id,
          name: m.name,
          price: m.price,
          targetSalePrice: m.targetSalePrice,
          category: m.category,
          brand: m.brand,
          marketplace: m.marketplace,
        })),
      };
    });

    res.json(enrichedSales);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, brandOrMarketplace, startDate } = req.body;
    if (!title?.trim() || !brandOrMarketplace?.trim() || !startDate) {
      return res.status(400).json({ error: 'Title, brand/marketplace, and startDate are required.' });
    }
    const created = await dataStore.create('saleEvents', {
      title: title.trim(),
      brandOrMarketplace: brandOrMarketplace.trim(),
      categoryTags: Array.isArray(req.body.categoryTags) ? req.body.categoryTags : ['General'],
      startDate: new Date(startDate).toISOString(),
      endDate: req.body.endDate ? new Date(req.body.endDate).toISOString() : null,
      expectedDiscountText: req.body.expectedDiscountText || '',
      maxDiscountPct: Number(req.body.maxDiscountPct || 0),
      status: req.body.status || 'predicted',
      confidence: req.body.confidence || 'medium',
      sourceUrl: req.body.sourceUrl || '',
      notes: req.body.notes || '',
      highlights: Array.isArray(req.body.highlights) ? req.body.highlights : [],
      extractedFromBlog: Boolean(req.body.extractedFromBlog),
      pinned: Boolean(req.body.pinned),
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.post('/extract', async (req, res, next) => {
  try {
    const { rawText, sourceUrl } = req.body;
    if (!rawText?.trim()) {
      return res.status(400).json({ error: 'Paste blog text or sale notes to extract.' });
    }
    const candidates = extractSalesFromText(rawText, sourceUrl);
    res.json({ candidates, count: candidates.length });
  } catch (err) {
    next(err);
  }
});

router.post('/bulk', async (req, res, next) => {
  try {
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    if (items.length === 0) {
      return res.status(400).json({ error: 'Provide at least one sale event to save.' });
    }
    const sanitized = items.map((s) => ({
      title: s.title,
      brandOrMarketplace: s.brandOrMarketplace || 'Multi-Brand',
      categoryTags: Array.isArray(s.categoryTags) ? s.categoryTags : ['General'],
      startDate: new Date(s.startDate).toISOString(),
      endDate: s.endDate ? new Date(s.endDate).toISOString() : null,
      expectedDiscountText: s.expectedDiscountText || '',
      maxDiscountPct: Number(s.maxDiscountPct || 0),
      status: s.status || 'predicted',
      confidence: s.confidence || 'medium',
      sourceUrl: s.sourceUrl || '',
      notes: s.notes || '',
      highlights: Array.isArray(s.highlights) ? s.highlights : [],
      extractedFromBlog: true,
      pinned: Boolean(s.pinned),
    }));
    const saved = await dataStore.insertMany('saleEvents', sanitized);
    res.status(201).json(saved);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const updated = await dataStore.updateById('saleEvents', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Sale event not found.' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await dataStore.deleteById('saleEvents', req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Sale event not found.' });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
