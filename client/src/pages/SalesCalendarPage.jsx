import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FileSearch, Plus, ShoppingBag, Sparkles, Tag, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { useTrove } from '../context/TroveContext.jsx';
import { Modal } from '../components/Modal.jsx';
import { formatMoney, formatMonthDay } from '../utils/formatters.js';

export function SalesCalendarPage() {
  const { dataRevision, notifyMutation, showToast, dashboard } = useTrove();
  const currency = dashboard?.budgetSummary?.config?.currency || '₹';

  const [sales, setSales] = useState([]);
  const [brandFilter, setBrandFilter] = useState('All');

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [extractModalOpen, setExtractModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    brandOrMarketplace: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
    expectedDiscountText: '',
    maxDiscountPct: '',
    categoryTags: 'Apparel, Tech',
    status: 'confirmed',
    sourceUrl: '',
    notes: '',
  });

  // Blog Extractor state
  const [rawText, setRawText] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [extracting, setExtracting] = useState(false);

  const loadSales = useCallback(async () => {
    try {
      const res = await api.get('/api/sales');
      setSales(res);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadSales();
  }, [loadSales, dataRevision]);

  const brands = ['All', ...Array.from(new Set(sales.map((s) => s.brandOrMarketplace).filter(Boolean)))];

  const handleSaveSale = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/sales', {
        ...form,
        maxDiscountPct: Number(form.maxDiscountPct || 0),
        categoryTags: form.categoryTags.split(',').map((t) => t.trim()).filter(Boolean),
      });
      setAddModalOpen(false);
      await loadSales();
      await notifyMutation('Sale event added to Sales Calendar');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/sales/${id}`);
      await loadSales();
      await notifyMutation('Removed sale event');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleExtract = async () => {
    if (!rawText.trim()) return;
    setExtracting(true);
    try {
      const res = await api.post('/api/sales/extract', { rawText, sourceUrl });
      setCandidates((res.candidates || []).map((c) => ({ ...c, selected: true })));
      if ((res.candidates || []).length === 0) {
        showToast('No brand/date lines recognized yet — try putting one sale per line with a brand & date.', 'error');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setExtracting(false);
    }
  };

  const handleImportExtracted = async () => {
    const selected = candidates.filter((c) => c.selected);
    if (selected.length === 0) return;
    try {
      await api.post('/api/sales/bulk', { items: selected });
      setExtractModalOpen(false);
      setRawText('');
      setCandidates([]);
      await loadSales();
      await notifyMutation(`Imported ${selected.length} sale(s) from blog text!`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const visibleSales = sales.filter((s) => brandFilter === 'All' || s.brandOrMarketplace === brandFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Sales Calendar</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Track upcoming brand & marketplace sales, spot overlaps with your Lifestyle Wishlist, or extract dates from blogs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setExtractModalOpen(true)} className="vault-btn-ghost text-xs sm:text-sm">
            <FileSearch className="w-4 h-4" />
            Extract from Blog
          </button>
          <button type="button" onClick={() => setAddModalOpen(true)} className="vault-btn-primary text-xs sm:text-sm">
            <Plus className="w-4 h-4" />
            Add Sale Window
          </button>
        </div>
      </div>

      {/* Extensible Blog Parser Banner */}
      <div className="vault-card p-4 flex items-start gap-3">
        <Sparkles className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
        <div className="text-xs sm:text-sm">
          <div className="font-bold">Smart Shopping Timing + Blog Extractor Ready</div>
          <p className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Every sale automatically cross-references your Lifestyle Wishlist. Use <strong>Extract from Blog</strong> now to parse sale roundup text, and once you share your specific blogs/sources later we can tailor direct URL scraping & extraction rules into <code>/api/sales/extract</code>.
          </p>
        </div>
      </div>

      {/* Brand Filters */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {brands.map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => setBrandFilter(b)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer border"
            style={
              brandFilter === b
                ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent)' }
                : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
            }
          >
            {b}
          </button>
        ))}
      </div>

      {/* Sales Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleSales.map((sale) => (
          <article key={sale._id} className="vault-card p-5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="text-xs font-bold px-2.5 py-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    {sale.brandOrMarketplace}
                  </span>
                  <span
                    className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: sale.status === 'live' ? 'rgba(52, 211, 153, 0.16)' : 'var(--bg-elevated)',
                      color: sale.status === 'live' ? 'var(--success)' : 'var(--text-secondary)',
                    }}
                  >
                    {sale.status}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(sale._id)}
                  className="p-1.5 rounded-lg cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <h3 className="text-base sm:text-lg font-bold mt-2.5">{sale.title}</h3>
              <div className="text-xs font-mono-num mt-1" style={{ color: 'var(--text-secondary)' }}>
                {formatMonthDay(sale.startDate)}
                {sale.endDate ? ` – ${formatMonthDay(sale.endDate)}` : ''}
                {sale.expectedDiscountText ? ` · ${sale.expectedDiscountText}` : ''}
              </div>

              {sale.notes && (
                <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                  {sale.notes}
                </p>
              )}

              {sale.matchedWishlistItems?.length > 0 && (
                <div
                  className="mt-3 p-3 rounded-xl border space-y-1.5"
                  style={{
                    backgroundColor: 'rgba(52, 211, 153, 0.08)',
                    borderColor: 'rgba(52, 211, 153, 0.25)',
                  }}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--success)' }}>
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Matches {sale.matchedWishlistItems.length} Wishlist Item(s)
                  </div>
                  {sale.matchedWishlistItems.map((item) => (
                    <div key={item._id} className="text-xs flex justify-between gap-2">
                      <span className="truncate">{item.name}</span>
                      <span className="font-mono-num shrink-0">{formatMoney(item.price, currency)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-wrap gap-1.5">
                {(sale.categoryTags || []).map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] px-2 py-0.5 rounded-md inline-flex items-center gap-1"
                    style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
                  >
                    <Tag className="w-2.5 h-2.5" /> {tag}
                  </span>
                ))}
              </div>
              {sale.sourceUrl && (
                <a
                  href={sale.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium inline-flex items-center gap-1 shrink-0"
                  style={{ color: 'var(--accent)' }}
                >
                  Source <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Add Sale Modal */}
      <Modal open={addModalOpen} onClose={() => setAddModalOpen(false)} title="Add Upcoming Sale">
        <form onSubmit={handleSaveSale} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Sale Title</label>
              <input
                className="vault-input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Flipkart Big Billion Days"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Brand / Marketplace</label>
              <input
                className="vault-input"
                value={form.brandOrMarketplace}
                onChange={(e) => setForm({ ...form, brandOrMarketplace: e.target.value })}
                placeholder="e.g., Flipkart, Nike"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Start Date</label>
              <input
                type="date"
                className="vault-input"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">End Date</label>
              <input
                type="date"
                className="vault-input"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Expected Discount Text</label>
              <input
                className="vault-input"
                value={form.expectedDiscountText}
                onChange={(e) => setForm({ ...form, expectedDiscountText: e.target.value })}
                placeholder="e.g., 40–60% off"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Categories (comma separated)</label>
              <input
                className="vault-input"
                value={form.categoryTags}
                onChange={(e) => setForm({ ...form, categoryTags: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="vault-btn-ghost" onClick={() => setAddModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="vault-btn-primary">
              Save Sale
            </button>
          </div>
        </form>
      </Modal>

      {/* Blog / Article Extractor Modal */}
      <Modal
        open={extractModalOpen}
        onClose={() => setExtractModalOpen(false)}
        title="Extract Sales from Blog / Roundup"
        subtitle="Paste sale article paragraphs or deal bullet points to auto-parse brands, dates, and discounts."
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Blog / Source URL (optional)</label>
            <input
              className="vault-input"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Blog Text / Sale Schedule Notes</label>
            <textarea
              rows={5}
              className="vault-input text-xs sm:text-sm"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste lines like:&#10;Myntra Right to Fashion Sale runs Dec 12 - Dec 17 with up to 60% off on footwear & apparel.&#10;Amazon Winter Electronics Sale starts Dec 20 offering 30% off on headphones."
            />
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={handleExtract} className="vault-btn-primary text-xs" disabled={extracting}>
              <FileSearch className="w-4 h-4" />
              {extracting ? 'Extracting...' : 'Parse Sales Info'}
            </button>
          </div>

          {candidates.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                Extracted Drafts ({candidates.length})
              </div>
              {candidates.map((c, idx) => (
                <label
                  key={idx}
                  className="vault-card-elevated p-3 flex items-start gap-3 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={c.selected}
                    onChange={(e) =>
                      setCandidates((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, selected: e.target.checked } : item))
                      )
                    }
                  />
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="font-bold text-sm">{c.title}</div>
                    <div className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {c.brandOrMarketplace} · {formatMonthDay(c.startDate)} – {formatMonthDay(c.endDate)} ·{' '}
                      <strong>{c.expectedDiscountText}</strong> ({c.confidence} confidence)
                    </div>
                  </div>
                </label>
              ))}
              <div className="flex justify-end pt-2">
                <button type="button" onClick={handleImportExtracted} className="vault-btn-primary text-xs">
                  Import Selected to Sales Calendar
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
