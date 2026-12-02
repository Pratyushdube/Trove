import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Landmark,
  Search,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useTrove } from '../context/TroveContext.jsx';
import { Modal } from '../components/Modal.jsx';
import { formatMoney, formatMonthDay, getCountdownInfo, getGreeting } from '../utils/formatters.js';

export function Homescreen() {
  const { dashboard, loadingDashboard, setActiveSection, setSearchOpen, notifyMutation, showToast } =
    useTrove();

  const [selectedTile, setSelectedTile] = useState(null); // { type: 'rule' | 'vault', data }
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (loadingDashboard || !dashboard) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 vault-card" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 vault-card" />
          ))}
        </div>
      </div>
    );
  }

  const {
    budgetSummary,
    upcomingEvents = [],
    overdueTasks = [],
    liveAndUpcomingSales = [],
    pinnedRules = [],
    pinnedLinks = [],
    primaryResume,
    pinnedVaultItems = [],
    counts = {},
  } = dashboard;

  const cur = budgetSummary?.config?.currency || '₹';
  const totals = budgetSummary?.totals || {};
  const alloc = budgetSummary?.allocations || {};

  const todayFormatted = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const timeFormatted = now.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const nextEvent = upcomingEvents[0];
  const nextEventCd = nextEvent ? getCountdownInfo(nextEvent.startAt) : null;
  const topSale = liveAndUpcomingSales[0];

  const handleToggleEvent = async (e, ev) => {
    e.stopPropagation();
    try {
      await api.patch(`/api/calendar/${ev._id}`, { completed: !ev.completed });
      await notifyMutation(ev.completed ? 'Marked pending' : 'Completed!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const budgetToneColor =
    budgetSummary?.statusTone === 'danger'
      ? 'var(--danger)'
      : budgetSummary?.statusTone === 'warning'
        ? 'var(--warning)'
        : budgetSummary?.statusTone === 'success'
          ? 'var(--success)'
          : 'var(--info)';

  return (
    <div className="space-y-8">
      {/* New-Tab Centered Hero Header + Spotlight Search */}
      <section className="text-center max-w-2xl mx-auto pt-2 pb-1 space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
            {todayFormatted} · <span className="font-mono-num">{timeFormatted}</span>
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
            {getGreeting(now)}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="w-full vault-card px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:border-amber-500/40"
        >
          <span className="flex items-center gap-3 text-sm" style={{ color: 'var(--text-muted)' }}>
            <Search className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            Search anything in your vault — rules, wishlist, docs, sales...
          </span>
          <kbd
            className="hidden sm:inline px-2 py-0.5 rounded-md text-[11px] font-mono-num"
            style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
          >
            Ctrl K
          </kbd>
        </button>
      </section>

      {/* Primary Launchpad Tiles (4 Clickable Bento Cards) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Monthly Wishlist Pace Tile */}
        <button
          type="button"
          onClick={() => setActiveSection('lifestyle')}
          className="vault-card p-5 text-left cursor-pointer flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Wishlist Budget
            </span>
            <ShoppingBag className="w-4 h-4 transition-transform group-hover:scale-110" style={{ color: 'var(--accent)' }} />
          </div>
          <div className="mt-4">
            <div className="text-2xl font-extrabold font-mono-num">
              {formatMoney(totals.committedTotal, cur)}
              <span className="text-xs font-normal ml-1.5" style={{ color: 'var(--text-muted)' }}>
                / {formatMoney(alloc.effectiveAllowance, cur)}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full mt-3 overflow-hidden" style={{ backgroundColor: 'var(--bg-elevated)' }}>
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, Math.max(4, totals.committedPct || 0))}%`,
                  backgroundColor: budgetToneColor,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-xs mt-2">
              <span className="font-semibold" style={{ color: budgetToneColor }}>
                {budgetSummary?.statusLabel}
              </span>
              <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                {totals.committedPct || 0}%
              </span>
            </div>
          </div>
        </button>

        {/* Next Countdown Tile */}
        <button
          type="button"
          onClick={() => setActiveSection('calendar')}
          className="vault-card p-5 text-left cursor-pointer flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Next Countdown
            </span>
            <CalendarClock className="w-4 h-4 transition-transform group-hover:scale-110" style={{ color: 'var(--info)' }} />
          </div>
          <div className="mt-4">
            {nextEvent ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-extrabold font-mono-num" style={{ color: 'var(--accent)' }}>
                    {nextEventCd?.badge}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {formatMonthDay(nextEvent.startAt)}
                  </span>
                </div>
                <p className="text-sm font-semibold truncate mt-1.5">{nextEvent.title}</p>
              </>
            ) : (
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                No upcoming events
              </p>
            )}
          </div>
        </button>

        {/* Sales Radar Tile */}
        <button
          type="button"
          onClick={() => setActiveSection('sales')}
          className="vault-card p-5 text-left cursor-pointer flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Sales Radar
            </span>
            <Tag className="w-4 h-4 transition-transform group-hover:scale-110" style={{ color: 'var(--success)' }} />
          </div>
          <div className="mt-4">
            {topSale ? (
              <>
                <div className="flex items-center gap-2">
                  <span
                    className="text-[11px] font-bold px-2 py-0.5 rounded-full uppercase"
                    style={{
                      backgroundColor: topSale.status === 'live' ? 'rgba(52, 211, 153, 0.16)' : 'var(--accent-soft)',
                      color: topSale.status === 'live' ? 'var(--success)' : 'var(--accent)',
                    }}
                  >
                    {topSale.status}
                  </span>
                  <span className="text-xs font-medium truncate" style={{ color: 'var(--text-muted)' }}>
                    {topSale.brandOrMarketplace}
                  </span>
                </div>
                <p className="text-sm font-semibold truncate mt-2">{topSale.title}</p>
              </>
            ) : (
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                No upcoming sales
              </p>
            )}
          </div>
        </button>

        {/* Resume & Career Docs Tile */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setActiveSection('career')}
          onKeyDown={(e) => e.key === 'Enter' && setActiveSection('career')}
          className="vault-card p-5 text-left cursor-pointer flex flex-col justify-between group hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Resume & Docs
            </span>
            <FileText className="w-4 h-4 transition-transform group-hover:scale-110" style={{ color: 'var(--accent)' }} />
          </div>
          <div className="mt-4">
            {primaryResume ? (
              <>
                <p className="text-sm font-semibold truncate">{primaryResume.title}</p>
                <div className="flex items-center justify-between gap-2 mt-2.5">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {counts.careerDocs || 0} docs
                  </span>
                  {(primaryResume.fileUrl || primaryResume.driveLinks?.isGoogleDrive) && (
                    <a
                      href={`/api/career/${primaryResume._id}/download`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs font-semibold inline-flex items-center gap-1 px-2.5 py-1 rounded-lg"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                    >
                      <Download className="w-3 h-3" />
                      Resume
                    </a>
                  )}
                </div>
              </>
            ) : (
              <span className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>
                + Add Resume & Docs
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Uncluttered New-Tab Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Upcoming Radar */}
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Up Next
            </h2>
            <button
              type="button"
              onClick={() => setActiveSection('calendar')}
              className="text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{ color: 'var(--accent)' }}
            >
              Calendar <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {overdueTasks.slice(0, 2).map((ev) => (
              <div
                key={ev._id}
                onClick={() => setActiveSection('calendar')}
                className="vault-card p-3.5 flex items-center justify-between gap-3 cursor-pointer"
                style={{ borderColor: 'rgba(251, 113, 133, 0.35)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={(e) => handleToggleEvent(e, ev)}
                    className="p-1 rounded-full cursor-pointer shrink-0"
                    style={{ color: 'var(--danger)' }}
                    title="Complete"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-semibold truncate">{ev.title}</span>
                </div>
                <span className="text-xs font-bold font-mono-num shrink-0" style={{ color: 'var(--danger)' }}>
                  {getCountdownInfo(ev.startAt).badge}
                </span>
              </div>
            ))}

            {upcomingEvents.slice(0, 4).map((ev) => {
              const cd = getCountdownInfo(ev.startAt);
              return (
                <div
                  key={ev._id}
                  onClick={() => setActiveSection('calendar')}
                  className="vault-card p-3.5 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => handleToggleEvent(e, ev)}
                      className="p-1 rounded-full cursor-pointer shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                      title="Complete"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{ev.title}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {formatMonthDay(ev.startAt)} · {ev.category || ev.eventType}
                      </div>
                    </div>
                  </div>
                  <span
                    className="text-xs font-bold font-mono-num px-2.5 py-1 rounded-lg shrink-0"
                    style={{
                      backgroundColor: cd.isToday ? 'var(--accent)' : 'var(--accent-soft)',
                      color: cd.isToday ? 'var(--accent-contrast)' : 'var(--accent)',
                    }}
                  >
                    {cd.badge}
                  </span>
                </div>
              );
            })}

            {overdueTasks.length === 0 && upcomingEvents.length === 0 && (
              <div className="vault-card p-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                Clear schedule today.
              </div>
            )}
          </div>
        </section>

        {/* Right: Clickable Pinned Tiles (Rules, Links, Vault) */}
        <section className="lg:col-span-5 space-y-5">
          {/* Pinned Finance Rules (clickable to open detail modal) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                <Landmark className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                Pinned Rules
              </h2>
              <button
                type="button"
                onClick={() => setActiveSection('finance')}
                className="text-xs font-semibold cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                All ({counts.rules || 0})
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {pinnedRules.slice(0, 3).map((rule) => (
                <button
                  key={rule._id}
                  type="button"
                  onClick={() => setSelectedTile({ type: 'rule', data: rule })}
                  className="vault-card p-3.5 text-left cursor-pointer"
                >
                  <div className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
                    {rule.title}
                  </div>
                  <div className="text-sm font-bold mt-0.5 truncate" style={{ color: 'var(--accent)' }}>
                    {rule.formulaOrRule}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          {pinnedLinks.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold uppercase tracking-wider px-1" style={{ color: 'var(--text-muted)' }}>
                Quick Links
              </h2>
              <div className="flex flex-wrap gap-2">
                {pinnedLinks.map((link) => (
                  <a
                    key={link._id}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="vault-card px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <span>{link.title}</span>
                    <ExternalLink className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Pinned Vault Notes (clickable to open detail modal) */}
          {pinnedVaultItems.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Vault Pins
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveSection('vault')}
                  className="text-xs font-semibold cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  Vault Box
                </button>
              </div>
              <div className="space-y-2">
                {pinnedVaultItems.slice(0, 3).map((item) => (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => setSelectedTile({ type: 'vault', data: item })}
                    className="vault-card p-3.5 w-full text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold truncate">{item.title}</span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {item.category}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Tile Detail Modal (for opening Pinned Rules or Vault Notes directly) */}
      <Modal
        open={Boolean(selectedTile)}
        onClose={() => setSelectedTile(null)}
        title={selectedTile?.data?.title || ''}
        subtitle={
          selectedTile?.type === 'rule'
            ? `Finance Rule · ${selectedTile?.data?.category}`
            : `Vault Box · ${selectedTile?.data?.category}`
        }
      >
        {selectedTile?.type === 'rule' && (
          <div className="space-y-3">
            <div
              className="p-3.5 rounded-xl font-bold text-sm"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              {selectedTile.data.formulaOrRule}
            </div>
            {selectedTile.data.summary && (
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {selectedTile.data.summary}
              </p>
            )}
            {selectedTile.data.example && (
              <div className="vault-card-elevated p-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                <strong>Example:</strong> {selectedTile.data.example}
              </div>
            )}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedTile(null);
                  setActiveSection('finance');
                }}
                className="vault-btn-primary text-xs"
              >
                Open Finance Vault
              </button>
            </div>
          </div>
        )}

        {selectedTile?.type === 'vault' && (
          <div className="space-y-3">
            {selectedTile.data.content && (
              <p className="text-sm whitespace-pre-line" style={{ color: 'var(--text-secondary)' }}>
                {selectedTile.data.content}
              </p>
            )}
            {selectedTile.data.url && (
              <a
                href={selectedTile.data.url}
                target="_blank"
                rel="noreferrer"
                className="vault-btn-ghost text-xs inline-flex"
              >
                Open Link <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedTile(null);
                  setActiveSection('vault');
                }}
                className="vault-btn-primary text-xs"
              >
                Open Vault Box
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
