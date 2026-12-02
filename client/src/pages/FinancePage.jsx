import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Link2,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Pencil,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useTrove } from '../context/TroveContext.jsx';
import { Modal } from '../components/Modal.jsx';
import { extractDomain, formatMoney, formatShortDate } from '../utils/formatters.js';

const RULE_CATEGORIES = ['All', 'Budgeting', 'Emergency', 'Investing', 'Tax', 'Credit & Debt', 'Insurance', 'Retirement', 'Other'];
const LINK_CATEGORIES = ['All', 'Brokerage', 'Banking', 'Tax & Compliance', 'Calculator', 'Credit Cards', 'Learning', 'Tracking', 'Other'];

export function FinancePage() {
  const { dataRevision, notifyMutation, showToast, dashboard } = useTrove();
  const currency = dashboard?.budgetSummary?.config?.currency || '₹';

  const [tab, setTab] = useState('rules'); // 'rules' | 'links' | 'ledger'
  const [data, setData] = useState({ rules: [], links: [], ledger: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Rule modal
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [ruleForm, setRuleForm] = useState({
    title: '',
    category: 'Budgeting',
    formulaOrRule: '',
    summary: '',
    example: '',
    tags: '',
    pinned: false,
  });

  // Link modal
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkForm, setLinkForm] = useState({
    title: '',
    url: '',
    category: 'Brokerage',
    description: '',
    pinned: false,
  });

  // Ledger modal
  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);
  const [ledgerForm, setLedgerForm] = useState({
    entryType: 'expense',
    title: '',
    amount: '',
    category: 'General',
    accountOrAsset: '',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const loadFinance = useCallback(async () => {
    try {
      const res = await api.get('/api/finance');
      setData(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadFinance();
  }, [loadFinance, dataRevision]);

  const openNewRule = () => {
    setEditingRule(null);
    setRuleForm({ title: '', category: 'Budgeting', formulaOrRule: '', summary: '', example: '', tags: '', pinned: false });
    setRuleModalOpen(true);
  };

  const openEditRule = (rule) => {
    setEditingRule(rule);
    setRuleForm({
      title: rule.title,
      category: rule.category || 'Budgeting',
      formulaOrRule: rule.formulaOrRule,
      summary: rule.summary || '',
      example: rule.example || '',
      tags: (rule.tags || []).join(', '),
      pinned: Boolean(rule.pinned),
    });
    setRuleModalOpen(true);
  };

  const saveRule = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...ruleForm,
        tags: ruleForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
      };
      if (editingRule) {
        await api.patch(`/api/finance/rules/${editingRule._id}`, payload);
      } else {
        await api.post('/api/finance/rules', payload);
      }
      setRuleModalOpen(false);
      await loadFinance();
      await notifyMutation(editingRule ? 'Thumb rule updated' : 'Thumb rule saved');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const togglePin = async (kind, item) => {
    try {
      await api.patch(`/api/finance/${kind}/${item._id}`, { pinned: !item.pinned });
      await loadFinance();
      await notifyMutation(item.pinned ? 'Unpinned from homescreen' : 'Pinned to homescreen');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteItem = async (kind, id) => {
    try {
      await api.delete(`/api/finance/${kind}/${id}`);
      await loadFinance();
      await notifyMutation('Removed from Finance vault');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const saveLink = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/finance/links', linkForm);
      setLinkForm({ title: '', url: '', category: 'Brokerage', description: '', pinned: false });
      setLinkModalOpen(false);
      await loadFinance();
      await notifyMutation('Finance link saved');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const saveLedger = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/finance/ledger', ledgerForm);
      setLedgerForm({
        entryType: 'expense',
        title: '',
        amount: '',
        category: 'General',
        accountOrAsset: '',
        date: new Date().toISOString().slice(0, 10),
        notes: '',
      });
      setLedgerModalOpen(false);
      await loadFinance();
      await notifyMutation('Ledger entry logged');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filteredRules = data.rules.filter((r) => {
    const matchCat = categoryFilter === 'All' || r.category === categoryFilter;
    const q = search.toLowerCase();
    const matchQ =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.formulaOrRule.toLowerCase().includes(q) ||
      (r.summary || '').toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const filteredLinks = data.links.filter((l) => {
    const matchCat = categoryFilter === 'All' || l.category === categoryFilter;
    const q = search.toLowerCase();
    const matchQ = !q || l.title.toLowerCase().includes(q) || l.url.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Finance Vault</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Thumb rules to never forget, important financial links, and a starter spending & investments ledger.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {tab === 'rules' && (
            <button type="button" onClick={openNewRule} className="vault-btn-primary text-xs sm:text-sm">
              <Plus className="w-4 h-4" /> Add Thumb Rule
            </button>
          )}
          {tab === 'links' && (
            <button type="button" onClick={() => setLinkModalOpen(true)} className="vault-btn-primary text-xs sm:text-sm">
              <Plus className="w-4 h-4" /> Save Link
            </button>
          )}
          {tab === 'ledger' && (
            <button type="button" onClick={() => setLedgerModalOpen(true)} className="vault-btn-primary text-xs sm:text-sm">
              <Plus className="w-4 h-4" /> Log Entry
            </button>
          )}
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl border self-start" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          {[
            { id: 'rules', label: `Thumb Rules (${data.rules.length})`, icon: BookOpen },
            { id: 'links', label: `Finance Links (${data.links.length})`, icon: Link2 },
            { id: 'ledger', label: `Spending & Investments`, icon: TrendingUp },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setCategoryFilter('All');
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition"
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                    : { color: 'var(--text-secondary)' }
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {tab !== 'ledger' && (
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              className="vault-input pl-9"
              placeholder={`Search ${tab === 'rules' ? 'rules & formulas' : 'links'}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* Category Filter Strip */}
      {tab !== 'ledger' && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(tab === 'rules' ? RULE_CATEGORIES : LINK_CATEGORIES).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer border"
              style={
                categoryFilter === cat
                  ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent)' }
                  : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
              }
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* TAB 1: THUMB RULES */}
      {tab === 'rules' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {!loading && filteredRules.length === 0 ? (
            <div className="vault-card p-8 text-center md:col-span-2" style={{ color: 'var(--text-muted)' }}>
              No thumb rules match your filter. Add your first financial rule!
            </div>
          ) : (
            filteredRules.map((rule) => (
              <article key={rule._id} className="vault-card p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
                      >
                        {rule.category}
                      </span>
                      <h3 className="text-base font-bold mt-2">{rule.title}</h3>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => togglePin('rules', rule)}
                        className="p-2 rounded-lg cursor-pointer"
                        style={{ color: rule.pinned ? 'var(--accent)' : 'var(--text-muted)' }}
                        title="Pin to Today homescreen"
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditRule(rule)}
                        className="p-2 rounded-lg cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                        title="Edit rule"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem('rules', rule._id)}
                        className="p-2 rounded-lg cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                        title="Delete rule"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div
                    className="mt-3 px-3.5 py-2.5 rounded-xl font-semibold text-sm border"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'color-mix(in srgb, var(--accent) 30%, transparent)',
                      color: 'var(--accent)',
                    }}
                  >
                    {rule.formulaOrRule}
                  </div>

                  {rule.summary && (
                    <p className="text-sm mt-3" style={{ color: 'var(--text-secondary)' }}>
                      {rule.summary}
                    </p>
                  )}

                  {rule.example && (
                    <div className="vault-card-elevated p-3 mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Example:{' '}
                      </span>
                      {rule.example}
                    </div>
                  )}
                </div>

                {rule.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {rule.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] px-2 py-0.5 rounded-md"
                        style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {/* TAB 2: FINANCE LINKS */}
      {tab === 'links' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLinks.map((link) => (
            <article key={link._id} className="vault-card p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
                  >
                    {link.category}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePin('links', link)}
                      className="p-1.5 rounded-lg cursor-pointer"
                      style={{ color: link.pinned ? 'var(--accent)' : 'var(--text-muted)' }}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteItem('links', link._id)}
                      className="p-1.5 rounded-lg cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="text-base font-bold mt-2">{link.title}</h3>
                <p className="text-xs font-mono-num truncate mt-0.5" style={{ color: 'var(--accent)' }}>
                  {extractDomain(link.url)}
                </p>
                {link.description && (
                  <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
                    {link.description}
                  </p>
                )}
              </div>

              <a
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="vault-btn-ghost w-full text-xs justify-between"
              >
                <span>Open Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </article>
          ))}
        </div>
      )}

      {/* TAB 3: SPENDING & INVESTMENTS FOUNDATION */}
      {tab === 'ledger' && (
        <div className="space-y-4">
          <div className="vault-card p-4 flex items-start gap-3" style={{ borderColor: 'var(--accent)' }}>
            <Sparkles className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
            <div className="text-xs sm:text-sm">
              <div className="font-bold">Spending & Investments Foundation (Phase 2 Ready)</div>
              <p className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                The MongoDB schema and API are already wired up so you can start logging expenses, income, or SIP investments right now — ready to expand into full charts, net-worth tracking, and bank statement imports later.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="vault-card p-4">
              <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Logged Investments
              </div>
              <div className="text-xl font-bold font-mono-num mt-1" style={{ color: 'var(--success)' }}>
                {formatMoney(data.summary?.totalInvestments || 0, currency)}
              </div>
            </div>
            <div className="vault-card p-4">
              <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Logged Expenses
              </div>
              <div className="text-xl font-bold font-mono-num mt-1" style={{ color: 'var(--danger)' }}>
                {formatMoney(data.summary?.totalExpenses || 0, currency)}
              </div>
            </div>
            <div className="vault-card p-4">
              <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Logged Income
              </div>
              <div className="text-xl font-bold font-mono-num mt-1" style={{ color: 'var(--info)' }}>
                {formatMoney(data.summary?.totalIncome || 0, currency)}
              </div>
            </div>
          </div>

          <div className="vault-card divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {data.ledger.length === 0 ? (
              <div className="p-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No ledger entries yet.
              </div>
            ) : (
              data.ledger.map((entry) => (
                <div
                  key={entry._id}
                  className="p-4 flex items-center justify-between gap-3"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor:
                            entry.entryType === 'investment'
                              ? 'rgba(52, 211, 153, 0.14)'
                              : entry.entryType === 'income'
                                ? 'rgba(96, 165, 250, 0.14)'
                                : 'rgba(251, 113, 133, 0.14)',
                          color:
                            entry.entryType === 'investment'
                              ? 'var(--success)'
                              : entry.entryType === 'income'
                                ? 'var(--info)'
                                : 'var(--danger)',
                        }}
                      >
                        {entry.entryType}
                      </span>
                      <span className="font-semibold text-sm truncate">{entry.title}</span>
                    </div>
                    <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      {entry.category}
                      {entry.accountOrAsset ? ` · ${entry.accountOrAsset}` : ''} · {formatShortDate(entry.date)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold font-mono-num text-sm">
                      {formatMoney(entry.amount, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteItem('ledger', entry._id)}
                      className="p-1.5 rounded-lg cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Rule Modal */}
      <Modal
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title={editingRule ? 'Edit Finance Thumb Rule' : 'Add Finance Thumb Rule'}
      >
        <form onSubmit={saveRule} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Rule Name</label>
              <input
                className="vault-input"
                value={ruleForm.title}
                onChange={(e) => setRuleForm({ ...ruleForm, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                className="vault-input"
                value={ruleForm.category}
                onChange={(e) => setRuleForm({ ...ruleForm, category: e.target.value })}
              >
                {RULE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Formula / Core Rule</label>
            <input
              className="vault-input"
              value={ruleForm.formulaOrRule}
              onChange={(e) => setRuleForm({ ...ruleForm, formulaOrRule: e.target.value })}
              placeholder="e.g., 100 - Age = % Equity Allocation"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Why / Notes</label>
            <textarea
              rows={2}
              className="vault-input"
              value={ruleForm.summary}
              onChange={(e) => setRuleForm({ ...ruleForm, summary: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Example</label>
            <input
              className="vault-input"
              value={ruleForm.example}
              onChange={(e) => setRuleForm({ ...ruleForm, example: e.target.value })}
              placeholder="e.g., At age 26, keep ~74% in equities"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Tags (comma separated)</label>
            <input
              className="vault-input"
              value={ruleForm.tags}
              onChange={(e) => setRuleForm({ ...ruleForm, tags: e.target.value })}
            />
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={ruleForm.pinned}
              onChange={(e) => setRuleForm({ ...ruleForm, pinned: e.target.checked })}
            />
            <span>Pin to Today homescreen</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="vault-btn-ghost" onClick={() => setRuleModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="vault-btn-primary">
              Save Rule
            </button>
          </div>
        </form>
      </Modal>

      {/* Link Modal */}
      <Modal open={linkModalOpen} onClose={() => setLinkModalOpen(false)} title="Save Finance Link">
        <form onSubmit={saveLink} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Portal / Resource Title</label>
            <input
              className="vault-input"
              value={linkForm.title}
              onChange={(e) => setLinkForm({ ...linkForm, title: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">URL</label>
              <input
                className="vault-input"
                value={linkForm.url}
                onChange={(e) => setLinkForm({ ...linkForm, url: e.target.value })}
                placeholder="https://..."
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                className="vault-input"
                value={linkForm.category}
                onChange={(e) => setLinkForm({ ...linkForm, category: e.target.value })}
              >
                {LINK_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Notes</label>
            <textarea
              rows={2}
              className="vault-input"
              value={linkForm.description}
              onChange={(e) => setLinkForm({ ...linkForm, description: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={linkForm.pinned}
              onChange={(e) => setLinkForm({ ...linkForm, pinned: e.target.checked })}
            />
            <span>Pin to Today homescreen</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="vault-btn-ghost" onClick={() => setLinkModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="vault-btn-primary">
              Save Link
            </button>
          </div>
        </form>
      </Modal>

      {/* Ledger Modal */}
      <Modal open={ledgerModalOpen} onClose={() => setLedgerModalOpen(false)} title="Log Spending or Investment">
        <form onSubmit={saveLedger} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {['expense', 'investment', 'income'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setLedgerForm({ ...ledgerForm, entryType: type })}
                className="py-2 rounded-xl text-xs font-bold uppercase cursor-pointer"
                style={
                  ledgerForm.entryType === type
                    ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                    : { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }
                }
              >
                {type}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                className="vault-input"
                value={ledgerForm.title}
                onChange={(e) => setLedgerForm({ ...ledgerForm, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Amount ({currency})</label>
              <input
                type="number"
                min="0"
                className="vault-input"
                value={ledgerForm.amount}
                onChange={(e) => setLedgerForm({ ...ledgerForm, amount: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <input
                className="vault-input"
                value={ledgerForm.category}
                onChange={(e) => setLedgerForm({ ...ledgerForm, category: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Account / Asset</label>
              <input
                className="vault-input"
                value={ledgerForm.accountOrAsset}
                onChange={(e) => setLedgerForm({ ...ledgerForm, accountOrAsset: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <input
                type="date"
                className="vault-input"
                value={ledgerForm.date}
                onChange={(e) => setLedgerForm({ ...ledgerForm, date: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="vault-btn-ghost" onClick={() => setLedgerModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="vault-btn-primary">
              Save Entry
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
