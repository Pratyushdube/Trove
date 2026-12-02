import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Save, SlidersHorizontal, Sparkles } from 'lucide-react';
import { api } from '../api/client.js';
import { useTrove } from '../context/TroveContext.jsx';
import { formatMoney } from '../utils/formatters.js';

export function BudgetEnginePage() {
  const { notifyMutation, showToast, setActiveSection } = useTrove();
  const [savedConfig, setSavedConfig] = useState(null);
  const [form, setForm] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadConfig = useCallback(async () => {
    try {
      const res = await api.get('/api/budget');
      setSavedConfig(res.config);
      setForm(res.config);
      setPreview(res.insights);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    if (!form) return;
    const timer = setTimeout(async () => {
      try {
        const sim = await api.post('/api/budget/simulate', form);
        setPreview(sim.insights);
      } catch {
        // Ignore transient simulation errors while typing
      }
    }, 140);
    return () => clearTimeout(timer);
  }, [form]);

  if (!form || !preview) {
    return <div className="vault-card p-8 animate-pulse">Loading Money Dial parameters...</div>;
  }

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/api/budget', form);
      setSavedConfig(res.config);
      setForm(res.config);
      setPreview(res.insights);
      await notifyMutation('Money Dial parameters saved — Lifestyle budget recalculated!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const cur = form.currency || '₹';
  const alloc = preview.allocations;
  const totals = preview.totals;
  const isDirty = JSON.stringify(form) !== JSON.stringify(savedConfig);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Budget Engine</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Money Dial</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Tweak the rules and thresholds that drive all calculations across Lifestyle Wishlist & Today&apos;s Budget Gauge.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isDirty && (
            <button
              type="button"
              onClick={() => setForm(savedConfig)}
              className="vault-btn-ghost text-xs sm:text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Revert
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveSection('lifestyle')}
            className="vault-btn-ghost text-xs sm:text-sm"
          >
            View Wishlist Impact
          </button>
        </div>
      </div>

      {/* Live Output Preview Banner */}
      <section className="vault-card p-5 border" style={{ borderColor: 'var(--accent)' }}>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
          <Sparkles className="w-3.5 h-3.5" />
          Live Parameter Preview {isDirty ? '(Unsaved Simulation)' : '(Active)'}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <div className="vault-card-elevated p-3.5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Effective Wishlist Cap
            </div>
            <div className="text-xl font-extrabold font-mono-num mt-1" style={{ color: 'var(--accent)' }}>
              {formatMoney(alloc.effectiveAllowance, cur)}
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Base {formatMoney(alloc.baseAllowance, cur)} + {formatMoney(alloc.rolloverBonus, cur)} rollover
            </div>
          </div>

          <div className="vault-card-elevated p-3.5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Sweet-Spot Range
            </div>
            <div className="text-xl font-extrabold font-mono-num mt-1" style={{ color: 'var(--success)' }}>
              {formatMoney(alloc.minTargetAmount, cur)} – {formatMoney(alloc.softWarningAmount, cur)}
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {form.minUtilizationPct}% floor to {form.softWarningPct}% warn
            </div>
          </div>

          <div className="vault-card-elevated p-3.5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Current Month Status
            </div>
            <div className="text-base sm:text-lg font-bold mt-1">{preview.statusLabel}</div>
            <div className="text-[11px] font-mono-num mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {formatMoney(totals.committedTotal, cur)} committed ({totals.committedPct}%)
            </div>
          </div>

          <div className="vault-card-elevated p-3.5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              50/30/20 Context
            </div>
            <div className="text-sm font-bold font-mono-num mt-1">
              {form.mode === 'income_percentage'
                ? `Invest ${formatMoney(alloc.investmentsAllocation, cur)}`
                : 'Fixed Cap Mode'}
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {form.mode === 'income_percentage'
                ? `Needs ${formatMoney(alloc.needsAllocation, cur)} · Wants ${formatMoney(alloc.lifestylePool, cur)}`
                : 'Independent of monthly salary'}
            </div>
          </div>
        </div>
      </section>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: Allowance Derivation Formula */}
        <section className="vault-card p-5 space-y-4">
          <h2 className="text-base font-bold">1. Monthly Allowance Calculation</h2>

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'income_percentage', label: 'Income Split Formula' },
              { id: 'fixed_cap', label: 'Fixed Monthly Cap' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => updateField('mode', m.id)}
                className="py-2.5 px-3 rounded-xl text-xs font-bold cursor-pointer border"
                style={
                  form.mode === m.id
                    ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent)' }
                    : { backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
                }
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Currency Symbol</label>
              <select
                className="vault-input"
                value={form.currency}
                onChange={(e) => updateField('currency', e.target.value)}
              >
                <option value="₹">₹ (INR)</option>
                <option value="$">$ (USD)</option>
                <option value="€">€ (EUR)</option>
                <option value="£">£ (GBP)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Salary / Reset Day (1–28)</label>
              <input
                type="number"
                min="1"
                max="28"
                className="vault-input font-mono-num"
                value={form.payDayOfMonth}
                onChange={(e) => updateField('payDayOfMonth', Number(e.target.value))}
              />
            </div>
          </div>

          {form.mode === 'income_percentage' ? (
            <div className="space-y-4 pt-1">
              <div>
                <label className="block text-xs font-medium mb-1">Monthly Take-Home Income ({cur})</label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className="vault-input font-mono-num"
                  value={form.monthlyIncome}
                  onChange={(e) => updateField('monthlyIncome', Number(e.target.value))}
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-medium mb-1">Needs %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="vault-input font-mono-num"
                    value={form.needsPct}
                    onChange={(e) => updateField('needsPct', Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Invest %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="vault-input font-mono-num"
                    value={form.investmentsPct}
                    onChange={(e) => updateField('investmentsPct', Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Lifestyle %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="vault-input font-mono-num"
                    value={form.lifestylePct}
                    onChange={(e) => updateField('lifestylePct', Number(e.target.value))}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium">Share of Lifestyle Pool for Shopping Wishlist</span>
                  <span className="font-bold font-mono-num" style={{ color: 'var(--accent)' }}>
                    {form.wishlistShareOfLifestylePct}% ({formatMoney(alloc.baseAllowance, cur)})
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  className="w-full accent-amber-500"
                  value={form.wishlistShareOfLifestylePct}
                  onChange={(e) => updateField('wishlistShareOfLifestylePct', Number(e.target.value))}
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium mb-1">Fixed Monthly Shopping Cap ({cur})</label>
              <input
                type="number"
                min="0"
                step="500"
                className="vault-input font-mono-num"
                value={form.fixedWishlistCap}
                onChange={(e) => updateField('fixedWishlistCap', Number(e.target.value))}
              />
            </div>
          )}
        </section>

        {/* Card 2: Over/Underspending Guardrails & Rollover */}
        <section className="vault-card p-5 space-y-4">
          <h2 className="text-base font-bold">2. Over / Underspending Guardrails & Rollover</h2>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium">Minimum Utilization Floor (Underspend Alert)</span>
              <span className="font-bold font-mono-num" style={{ color: 'var(--info)' }}>
                {form.minUtilizationPct}% ({formatMoney(alloc.minTargetAmount, cur)})
              </span>
            </div>
            <input
              type="range"
              min="20"
              max="90"
              step="5"
              className="w-full accent-amber-500"
              value={form.minUtilizationPct}
              onChange={(e) => updateField('minUtilizationPct', Number(e.target.value))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Soft Warning Threshold (%)</label>
              <input
                type="number"
                min="50"
                max="120"
                className="vault-input font-mono-num"
                value={form.softWarningPct}
                onChange={(e) => updateField('softWarningPct', Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Hard Cap Ceiling (%)</label>
              <input
                type="number"
                min="80"
                max="150"
                className="vault-input font-mono-num"
                value={form.hardCapPct}
                onChange={(e) => updateField('hardCapPct', Number(e.target.value))}
              />
            </div>
          </div>

          <div className="vault-card-elevated p-3.5 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm font-semibold">Allow Unused Budget Rollover</span>
              <input
                type="checkbox"
                checked={form.allowRollover}
                onChange={(e) => updateField('allowRollover', e.target.checked)}
              />
            </label>

            {form.allowRollover && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Max Rollover Bonus (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="vault-input font-mono-num"
                    value={form.maxRolloverPct}
                    onChange={(e) => updateField('maxRolloverPct', Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Carryover From Last Month ({cur})</label>
                  <input
                    type="number"
                    min="0"
                    className="vault-input font-mono-num"
                    value={form.previousMonthUnused}
                    onChange={(e) => updateField('previousMonthUnused', Number(e.target.value))}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Big-Ticket Alert Threshold ({cur})</label>
              <input
                type="number"
                min="0"
                step="500"
                className="vault-input font-mono-num"
                value={form.bigTicketThreshold}
                onChange={(e) => updateField('bigTicketThreshold', Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Target Sale Discount (%)</label>
              <input
                type="number"
                min="0"
                max="80"
                className="vault-input font-mono-num"
                value={form.targetSaleDiscountPct}
                onChange={(e) => updateField('targetSaleDiscountPct', Number(e.target.value))}
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button type="submit" className="vault-btn-primary w-full sm:w-auto" disabled={saving}>
              <Save className="w-4 h-4" />
              {saving ? 'Saving Parameters...' : 'Save Budgeting Parameters'}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
