import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ExternalLink,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  Pencil,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useTrove } from '../context/TroveContext.jsx';
import { Modal } from '../components/Modal.jsx';
import { formatMoney, formatMonthDay } from '../utils/formatters.js';

const CATEGORIES = ['Tech', 'Apparel', 'Home', 'Fitness', 'Grooming', 'Books & Gear', 'Travel', 'Other'];
const PRIORITIES = [
  { id: 'must_have', label: 'Must Have' },
  { id: 'want', label: 'Want' },
  { id: 'someday', label: 'Someday' },
];
const STATUS_TABS = [
  { id: 'active', label: 'Active & Planned' },
  { id: 'planned', label: 'This Month' },
  { id: 'wishlist', label: 'Wishlist Backlog' },
  { id: 'purchased', label: 'Purchased' },
];

export function LifestylePage() {
  const { dataRevision, notifyMutation, showToast, setActiveSection } = useTrove();
  const [payload, setPayload] = useState({ items: [], budgetInsights: null });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('active');
  const [catFilter, setCatFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    brand: '',
    marketplace: '',
    price: '',
    targetSalePrice: '',
    category: 'Tech',
    priority: 'want',
    status: 'wishlist',
    url: '',
    notes: '',
  });

  const loadLifestyle = useCallback(async () => {
    try {
      const res = await api.get('/api/lifestyle');
      setPayload(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadLifestyle();
  }, [loadLifestyle, dataRevision]);

  const openNew = () => {
    setEditing(null);
    setForm({
      name: '',
      brand: '',
      marketplace: '',
      price: '',
      targetSalePrice: '',
      category: 'Tech',
      priority: 'want',
      status: 'wishlist',
      url: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name,
      brand: item.brand || '',
      marketplace: item.marketplace || '',
      price: item.price ?? '',
      targetSalePrice: item.targetSalePrice ?? '',
      category: item.category || 'Other',
      priority: item.priority || 'want',
      status: item.status || 'wishlist',
      url: item.url || '',
      notes: item.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const body = {
        ...form,
        price: Number(form.price),
        targetSalePrice: form.targetSalePrice !== '' ? Number(form.targetSalePrice) : null,
      };
      if (editing) {
        await api.patch(`/api/lifestyle/${editing._id}`, body);
      } else {
        await api.post('/api/lifestyle', body);
      }
      setModalOpen(false);
      await loadLifestyle();
      await notifyMutation(editing ? 'Wishlist item updated' : 'Added to wishlist');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const changeStatus = async (item, nextStatus) => {
    try {
      await api.patch(`/api/lifestyle/${item._id}`, { status: nextStatus });
      await loadLifestyle();
      await notifyMutation(`Moved "${item.name}" to ${nextStatus}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const removeItem = async (id) => {
    try {
      await api.delete(`/api/lifestyle/${id}`);
      await loadLifestyle();
      await notifyMutation('Removed wishlist item');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const bi = payload.budgetInsights;
  const cur = bi?.config?.currency || '₹';
  const alloc = bi?.allocations || {};
  const totals = bi?.totals || {};

  const filteredItems = payload.items.filter((item) => {
    const matchStatus =
      statusFilter === 'active'
        ? item.status === 'planned' || item.status === 'wishlist'
        : item.status === statusFilter;
    const matchCat = catFilter === 'All' || item.category === catFilter;
    return matchStatus && matchCat;
  });

  const statusToneColor =
    bi?.statusTone === 'danger'
      ? 'var(--danger)'
      : bi?.statusTone === 'warning'
        ? 'var(--warning)'
        : bi?.statusTone === 'success'
          ? 'var(--success)'
          : 'var(--info)';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Lifestyle & Wishlist</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Track purchases against your monthly allowance so you stay inside your sweet spot — never over or underspending.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setActiveSection('budget')} className="vault-btn-ghost text-xs sm:text-sm">
            <SlidersHorizontal className="w-4 h-4" />
            Tune Money Dial
          </button>
          <button type="button" onClick={openNew} className="vault-btn-primary text-xs sm:text-sm">
            <Plus className="w-4 h-4" />
            Add Wishlist Item
          </button>
        </div>
      </div>

      {/* Live Monthly Budget Pacing Card */}
      {bi && (
        <section className="vault-card p-5 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Month {bi.monthKey} · Powered by Money Dial
                </span>
                <span
                  className="text-xs font-bold px-2.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    color: statusToneColor,
                  }}
                >
                  {bi.statusLabel}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-2xl sm:text-3xl font-extrabold font-mono-num">
                  {formatMoney(totals.committedTotal, cur)}
                </span>
                <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  committed of{' '}
                  <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(alloc.effectiveAllowance, cur)}
                  </strong>{' '}
                  monthly budget
                </span>
                {alloc.rolloverBonus > 0 && (
                  <span className="text-xs px-2 py-0.5 rounded-md" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}>
                    +{formatMoney(alloc.rolloverBonus, cur)} rollover included
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
              <div className="vault-card-elevated px-3 py-2">
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Purchased
                </div>
                <div className="text-sm sm:text-base font-bold font-mono-num">
                  {formatMoney(totals.spentThisMonth, cur)}
                </div>
              </div>
              <div className="vault-card-elevated px-3 py-2">
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Planned
                </div>
                <div className="text-sm sm:text-base font-bold font-mono-num" style={{ color: 'var(--accent)' }}>
                  {formatMoney(totals.plannedCostThisMonth, cur)}
                </div>
              </div>
              <div className="vault-card-elevated px-3 py-2">
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Free Room
                </div>
                <div
                  className="text-sm sm:text-base font-bold font-mono-num"
                  style={{ color: totals.remainingAfterPlanned < 0 ? 'var(--danger)' : 'var(--success)' }}
                >
                  {formatMoney(totals.remainingAfterPlanned, cur)}
                </div>
              </div>
            </div>
          </div>

          {/* Multi-Zone Gauge with Sweet-Spot Markers */}
          <div className="space-y-2">
            <div className="relative h-4 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-elevated)' }}>
              {/* Sweet spot background band */}
              <div
                className="absolute inset-y-0 opacity-20"
                style={{
                  left: `${Math.min(100, bi.config.minUtilizationPct)}%`,
                  width: `${Math.max(0, Math.min(100, bi.config.softWarningPct) - bi.config.minUtilizationPct)}%`,
                  backgroundColor: 'var(--success)',
                }}
              />
              {/* Spent segment */}
              <div
                className="absolute inset-y-0 left-0 transition-all"
                style={{
                  width: `${Math.min(100, totals.spentPct || 0)}%`,
                  backgroundColor: 'var(--success)',
                }}
                title={`Purchased: ${totals.spentPct}%`}
              />
              {/* Planned segment */}
              <div
                className="absolute inset-y-0 transition-all opacity-85"
                style={{
                  left: `${Math.min(100, totals.spentPct || 0)}%`,
                  width: `${Math.max(0, Math.min(100 - (totals.spentPct || 0), (totals.committedPct || 0) - (totals.spentPct || 0)))}%`,
                  backgroundColor: totals.committedTotal > alloc.effectiveAllowance ? 'var(--danger)' : 'var(--accent)',
                }}
                title={`Planned: ${totals.committedPct}%`}
              />
              {/* Month Elapsed Marker */}
              <div
                className="absolute top-0 bottom-0 w-0.5"
                style={{ left: `${Math.min(99, totals.monthElapsedPct || 0)}%`, backgroundColor: 'var(--text-primary)' }}
                title={`Day ${totals.dayOfMonth} of ${totals.daysInMonth}`}
              />
            </div>

            <div className="flex flex-wrap justify-between gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span>
                Sweet-spot floor: <strong className="font-mono-num">{bi.config.minUtilizationPct}%</strong> (
                {formatMoney(alloc.minTargetAmount, cur)})
              </span>
              <span>
                Month elapsed: <strong className="font-mono-num">{totals.monthElapsedPct}%</strong> (Day {totals.dayOfMonth}/{totals.daysInMonth})
              </span>
              <span>
                Soft warn: <strong className="font-mono-num">{bi.config.softWarningPct}%</strong> · Hard cap:{' '}
                <strong className="font-mono-num">{bi.config.hardCapPct}%</strong>
              </span>
            </div>
          </div>

          {/* Insights + Category Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
            <div className="lg:col-span-7 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                Budget Insights
              </div>
              {(bi.insights || []).map((ins, i) => (
                <div key={i} className="vault-card-elevated p-3">
                  <div className="text-sm font-semibold">{ins.title}</div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {ins.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Category Split This Month
              </div>
              <div className="vault-card-elevated p-3.5 space-y-2.5">
                {bi.categoryBreakdown?.length > 0 ? (
                  bi.categoryBreakdown.map((cat) => (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{cat.category}</span>
                        <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                          {formatMoney(cat.amount, cur)} ({cat.sharePct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        <div className="h-full rounded-full" style={{ width: `${cat.sharePct}%`, backgroundColor: 'var(--accent)' }} />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Plan or purchase items this month to see category distribution.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {STATUS_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusFilter(t.id)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer border"
              style={
                statusFilter === t.id
                  ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                  : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        <select
          className="vault-input w-full md:w-44"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Wishlist Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {!loading && filteredItems.length === 0 ? (
          <div className="vault-card p-8 text-center md:col-span-2" style={{ color: 'var(--text-muted)' }}>
            No items in this view yet. Add something you want to plan thoughtfully!
          </div>
        ) : (
          filteredItems.map((item) => {
            const saleMatch = item.matchedSales?.[0];
            const discountPotential =
              item.targetSalePrice != null && item.price > item.targetSalePrice
                ? item.price - item.targetSalePrice
                : 0;
            return (
              <article key={item._id} className="vault-card p-4 sm:p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
                      >
                        {item.category}
                      </span>
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: item.priority === 'must_have' ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                          color: item.priority === 'must_have' ? 'var(--accent)' : 'var(--text-muted)',
                        }}
                      >
                        {PRIORITIES.find((p) => p.id === item.priority)?.label || item.priority}
                      </span>
                      <span
                        className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor:
                            item.status === 'planned'
                              ? 'rgba(96, 165, 250, 0.14)'
                              : item.status === 'purchased'
                                ? 'rgba(52, 211, 153, 0.14)'
                                : 'var(--bg-elevated)',
                          color:
                            item.status === 'planned'
                              ? 'var(--info)'
                              : item.status === 'purchased'
                                ? 'var(--success)'
                                : 'var(--text-muted)',
                        }}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => openEdit(item)} className="p-1.5 rounded-lg cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => removeItem(item._id)} className="p-1.5 rounded-lg cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-baseline justify-between gap-3">
                    <h3 className="text-base font-bold">{item.name}</h3>
                    <div className="text-right shrink-0">
                      <div className="text-base font-extrabold font-mono-num">{formatMoney(item.price, cur)}</div>
                      {discountPotential > 0 && (
                        <div className="text-[11px] font-mono-num" style={{ color: 'var(--success)' }}>
                          Target {formatMoney(item.targetSalePrice, cur)} (save {formatMoney(discountPotential, cur)})
                        </div>
                      )}
                    </div>
                  </div>

                  {(item.brand || item.marketplace) && (
                    <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {[item.brand, item.marketplace].filter(Boolean).join(' · ')}
                    </p>
                  )}

                  {item.notes && (
                    <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                      {item.notes}
                    </p>
                  )}

                  {saleMatch && (
                    <button
                      type="button"
                      onClick={() => setActiveSection('sales')}
                      className="mt-3 w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer"
                      style={{
                        backgroundColor: 'rgba(52, 211, 153, 0.08)',
                        borderColor: 'rgba(52, 211, 153, 0.25)',
                        color: 'var(--success)',
                      }}
                    >
                      <span className="flex items-center gap-1.5 font-semibold truncate">
                        <Tag className="w-3.5 h-3.5 shrink-0" />
                        Sale Match: {saleMatch.title}
                      </span>
                      <span className="font-mono-num shrink-0">{formatMonthDay(saleMatch.startDate)}</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex flex-wrap gap-1.5">
                    {item.status !== 'planned' && item.status !== 'purchased' && (
                      <button
                        type="button"
                        onClick={() => changeStatus(item, 'planned')}
                        className="text-xs font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        Plan This Month
                      </button>
                    )}
                    {item.status === 'planned' && (
                      <button
                        type="button"
                        onClick={() => changeStatus(item, 'wishlist')}
                        className="text-xs font-medium px-2.5 py-1.5 rounded-lg cursor-pointer"
                        style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
                      >
                        Move to Backlog
                      </button>
                    )}
                    {item.status !== 'purchased' && (
                      <button
                        type="button"
                        onClick={() => changeStatus(item, 'purchased')}
                        className="text-xs font-semibold px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        style={{ backgroundColor: 'rgba(52, 211, 153, 0.14)', color: 'var(--success)' }}
                      >
                        <Check className="w-3 h-3" /> Purchased
                      </button>
                    )}
                  </div>

                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium inline-flex items-center gap-1"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      View <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Add / Edit Wishlist Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Wishlist Item' : 'Add to Lifestyle Wishlist'}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Item Name</label>
            <input
              className="vault-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Price ({cur})</label>
              <input
                type="number"
                min="0"
                className="vault-input"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Target Sale Price ({cur}, optional)</label>
              <input
                type="number"
                min="0"
                className="vault-input"
                value={form.targetSalePrice}
                onChange={(e) => setForm({ ...form, targetSalePrice: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Brand</label>
              <input
                className="vault-input"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="e.g., Nike, Sony"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Marketplace</label>
              <input
                className="vault-input"
                value={form.marketplace}
                onChange={(e) => setForm({ ...form, marketplace: e.target.value })}
                placeholder="e.g., Amazon, Myntra"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                className="vault-input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Priority</label>
              <select
                className="vault-input"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                {PRIORITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <select
                className="vault-input"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="wishlist">Wishlist Backlog</option>
                <option value="planned">Plan This Month</option>
                <option value="purchased">Purchased</option>
                <option value="skipped">Skipped</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Product Link</label>
            <input
              className="vault-input"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://..."
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Notes</label>
            <textarea
              rows={2}
              className="vault-input"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="vault-btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="vault-btn-primary">
              <ShoppingBag className="w-4 h-4" />
              Save Item
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
