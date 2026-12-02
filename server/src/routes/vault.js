import express from 'express';
import { dataStore } from '../services/dataStore.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const items = await dataStore.list('vaultItems', {}, { pinned: -1, updatedAt: -1 });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { title } = req.body;
    if (!title?.trim()) {
      return res.status(400).json({ error: 'Title is required.' });
    }
    const created = await dataStore.create('vaultItems', {
      title: title.trim(),
      content: req.body.content || '',
      kind: req.body.kind || 'note',
      category: req.body.category || 'General',
      tags: Array.isArray(req.body.tags) ? req.body.tags : [],
      url: req.body.url || '',
      checklist: Array.isArray(req.body.checklist) ? req.body.checklist : [],
      pinned: Boolean(req.body.pinned),
      colorAccent: req.body.colorAccent || 'amber',
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const updated = await dataStore.updateById('vaultItems', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Vault item not found.' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await dataStore.deleteById('vaultItems', req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Vault item not found.' });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
