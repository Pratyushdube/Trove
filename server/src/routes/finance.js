import express from 'express';
import { dataStore } from '../services/dataStore.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const [rules, links, ledger] = await Promise.all([
      dataStore.list('financeRules', {}, { pinned: -1, createdAt: -1 }),
      dataStore.list('financeLinks', {}, { pinned: -1, createdAt: -1 }),
      dataStore.list('financeLedger', {}, { date: -1 }),
    ]);

    const summary = ledger.reduce(
      (acc, entry) => {
        const amt = Number(entry.amount || 0);
        if (entry.entryType === 'expense') acc.totalExpenses += amt;
        else if (entry.entryType === 'investment') acc.totalInvestments += amt;
        else if (entry.entryType === 'income') acc.totalIncome += amt;
        return acc;
      },
      { totalExpenses: 0, totalInvestments: 0, totalIncome: 0 }
    );

    res.json({ rules, links, ledger, summary });
  } catch (err) {
    next(err);
  }
});

// Finance Thumb Rules
router.post('/rules', async (req, res, next) => {
  try {
    const { title, formulaOrRule } = req.body;
    if (!title?.trim() || !formulaOrRule?.trim()) {
      return res.status(400).json({ error: 'Title and rule/formula are required.' });
    }
    const created = await dataStore.create('financeRules', {
      title: title.trim(),
      category: req.body.category || 'Budgeting',
      formulaOrRule: formulaOrRule.trim(),
      summary: req.body.summary || '',
      example: req.body.example || '',
      tags: Array.isArray(req.body.tags) ? req.body.tags : [],
      pinned: Boolean(req.body.pinned),
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/rules/:id', async (req, res, next) => {
  try {
    const updated = await dataStore.updateById('financeRules', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Rule not found.' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/rules/:id', async (req, res, next) => {
  try {
    const deleted = await dataStore.deleteById('financeRules', req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Rule not found.' });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

// Finance Links
router.post('/links', async (req, res, next) => {
  try {
    const { title, url } = req.body;
    if (!title?.trim() || !url?.trim()) {
      return res.status(400).json({ error: 'Title and URL are required.' });
    }
    const normalizedUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    const created = await dataStore.create('financeLinks', {
      title: title.trim(),
      url: normalizedUrl,
      category: req.body.category || 'Other',
      description: req.body.description || '',
      tags: Array.isArray(req.body.tags) ? req.body.tags : [],
      pinned: Boolean(req.body.pinned),
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/links/:id', async (req, res, next) => {
  try {
    const updated = await dataStore.updateById('financeLinks', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Link not found.' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/links/:id', async (req, res, next) => {
  try {
    const deleted = await dataStore.deleteById('financeLinks', req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Link not found.' });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

// Spending & Investments Ledger Foundation
router.post('/ledger', async (req, res, next) => {
  try {
    const { entryType, title, amount } = req.body;
    if (!['expense', 'income', 'investment'].includes(entryType)) {
      return res.status(400).json({ error: 'Valid entryType (expense, income, investment) is required.' });
    }
    if (!title?.trim() || Number.isNaN(Number(amount)) || Number(amount) < 0) {
      return res.status(400).json({ error: 'Title and valid non-negative amount are required.' });
    }
    const created = await dataStore.create('financeLedger', {
      entryType,
      title: title.trim(),
      amount: Number(amount),
      category: req.body.category || 'General',
      accountOrAsset: req.body.accountOrAsset || '',
      date: req.body.date ? new Date(req.body.date).toISOString() : new Date().toISOString(),
      recurring: Boolean(req.body.recurring),
      notes: req.body.notes || '',
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/ledger/:id', async (req, res, next) => {
  try {
    const updated = await dataStore.updateById('financeLedger', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Ledger entry not found.' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/ledger/:id', async (req, res, next) => {
  try {
    const deleted = await dataStore.deleteById('financeLedger', req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Ledger entry not found.' });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
