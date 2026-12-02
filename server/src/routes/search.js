import express from 'express';
import { dataStore } from '../services/dataStore.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const q = (req.query.q || '').toString().trim().toLowerCase();
    if (!q) return res.json({ results: [] });

    const [rules, links, wishlist, career, events, sales, vault] = await Promise.all([
      dataStore.list('financeRules'),
      dataStore.list('financeLinks'),
      dataStore.list('wishlistItems'),
      dataStore.list('careerDocuments'),
      dataStore.list('calendarEvents'),
      dataStore.list('saleEvents'),
      dataStore.list('vaultItems'),
    ]);

    const matches = (fields) => fields.some((f) => String(f || '').toLowerCase().includes(q));

    const results = [
      ...rules
        .filter((r) => matches([r.title, r.formulaOrRule, r.summary, r.category, ...(r.tags || [])]))
        .map((r) => ({ id: r._id, section: 'finance', type: 'Finance Rule', title: r.title, subtitle: r.formulaOrRule })),
      ...links
        .filter((l) => matches([l.title, l.url, l.description, l.category]))
        .map((l) => ({ id: l._id, section: 'finance', type: 'Finance Link', title: l.title, subtitle: l.url })),
      ...wishlist
        .filter((w) => matches([w.name, w.brand, w.marketplace, w.category, w.notes]))
        .map((w) => ({ id: w._id, section: 'lifestyle', type: 'Wishlist', title: w.name, subtitle: `${w.category} · ${w.status}` })),
      ...career
        .filter((d) => matches([d.title, d.docType, d.categoryLabel, d.notes, ...(d.tags || [])]))
        .map((d) => ({ id: d._id, section: 'career', type: 'Career Doc', title: d.title, subtitle: d.categoryLabel || d.docType })),
      ...events
        .filter((e) => matches([e.title, e.description, e.category, e.eventType]))
        .map((e) => ({ id: e._id, section: 'calendar', type: 'Calendar', title: e.title, subtitle: new Date(e.startAt).toLocaleDateString() })),
      ...sales
        .filter((s) => matches([s.title, s.brandOrMarketplace, s.expectedDiscountText, ...(s.categoryTags || [])]))
        .map((s) => ({ id: s._id, section: 'sales', type: 'Sale Event', title: s.title, subtitle: `${s.brandOrMarketplace} · ${s.expectedDiscountText}` })),
      ...vault
        .filter((v) => matches([v.title, v.content, v.category, ...(v.tags || [])]))
        .map((v) => ({ id: v._id, section: 'vault', type: 'Vault Box', title: v.title, subtitle: v.category })),
    ];

    res.json({ results: results.slice(0, 25) });
  } catch (err) {
    next(err);
  }
});

export default router;
