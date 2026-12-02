import { useState } from 'react';
import {
  LayoutDashboard,
  Landmark,
  ShoppingBag,
  SlidersHorizontal,
  Briefcase,
  CalendarClock,
  Tag,
  Archive,
  Search,
  Plus,
  Sun,
  Moon,
  MoreHorizontal,
  X,
  Vault,
} from 'lucide-react';
import { useTrove } from '../context/TroveContext.jsx';

export const NAV_ITEMS = [
  { id: 'today', label: 'Today', shortLabel: 'Today', icon: LayoutDashboard },
  { id: 'finance', label: 'Finance', shortLabel: 'Finance', icon: Landmark },
  { id: 'lifestyle', label: 'Lifestyle', shortLabel: 'Wishlist', icon: ShoppingBag },
  { id: 'budget', label: 'Money Dial', shortLabel: 'Budgeting', icon: SlidersHorizontal },
  { id: 'career', label: 'Career', shortLabel: 'Career', icon: Briefcase },
  { id: 'calendar', label: 'Calendar', shortLabel: 'Calendar', icon: CalendarClock },
  { id: 'sales', label: 'Sales', shortLabel: 'Sales', icon: Tag },
  { id: 'vault', label: 'Vault', shortLabel: 'Vault', icon: Archive },
];

const MOBILE_PRIMARY_IDS = ['today', 'finance', 'lifestyle', 'calendar'];

export function Layout({ children }) {
  const {
    activeSection,
    setActiveSection,
    theme,
    toggleTheme,
    setSearchOpen,
    setQuickCaptureOpen,
    dashboard,
    toast,
  } = useTrove();

  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  const storageLabel =
    dashboard?.storageMode === 'mongodb' ? 'MongoDB' : 'Local Vault';

  const handleNavClick = (id) => {
    setActiveSection(id);
    setMoreSheetOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const mobileOverflowItems = NAV_ITEMS.filter((item) => !MOBILE_PRIMARY_IDS.includes(item.id));
  const isOverflowActive = mobileOverflowItems.some((item) => item.id === activeSection);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Hero Navigation Banner (Desktop + Mobile) */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => handleNavClick('today')}
            className="flex items-center gap-2.5 cursor-pointer shrink-0 group"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm transition-transform group-hover:scale-105"
              style={{
                background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
                color: 'var(--accent-contrast)',
              }}
            >
              <Vault className="w-4 h-4" />
            </div>
            <div className="text-left">
              <div className="font-extrabold tracking-tight text-base leading-none">Trove</div>
              <div className="text-[10px] font-medium mt-0.5 hidden sm:block" style={{ color: 'var(--text-muted)' }}>
                {storageLabel}
              </div>
            </div>
          </button>

          {/* Desktop Center Hero Nav */}
          <nav
            className="hidden lg:flex items-center gap-1 p-1 rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--on-accent-soft)',
                          boxShadow: 'inset 0 0 0 1px rgba(245, 158, 11, 0.25)',
                        }
                      : {
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border text-xs flex items-center gap-2 cursor-pointer transition hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              aria-label="Search vault"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Search</span>
              <kbd
                className="hidden xl:inline px-1.5 py-0.5 rounded text-[10px] font-mono-num"
                style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)' }}
              >
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border cursor-pointer transition hover:opacity-80"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              title="Toggle light/dark theme"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setQuickCaptureOpen(true)}
              className="vault-btn-primary px-3 py-1.5 text-xs min-h-0 h-9"
            >
              <Plus className="w-4 h-4" />
              <span>Store</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 pb-24 lg:pb-12">
        <div
          key={activeSection}
          className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 animate-section-enter"
        >
          {children}
        </div>
      </main>

      {/* Mobile Sleek Frosted Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t pb-safe backdrop-blur-xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="grid grid-cols-5 px-1 pt-1.5">
          {MOBILE_PRIMARY_IDS.map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id);
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl cursor-pointer transition"
                style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold">{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreSheetOpen(true)}
            className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl cursor-pointer transition"
            style={{ color: isOverflowActive || moreSheetOpen ? 'var(--accent)' : 'var(--text-muted)' }}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="text-[11px] font-semibold">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More Sections" Sheet */}
      {moreSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
          onClick={() => setMoreSheetOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl p-5 pb-8 border-t space-y-4 backdrop-blur-xl"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">All Vault Sections</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {storageLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                className="p-2 rounded-xl"
                style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {mobileOverflowItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className="flex items-center gap-2.5 p-3.5 rounded-xl border text-left cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent-soft)',
                            borderColor: 'var(--accent)',
                            color: 'var(--on-accent-soft)',
                          }
                        : {
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-semibold">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm animate-section-enter">
          <div
            className="px-4 py-3 rounded-xl shadow-xl border text-sm font-medium backdrop-blur-xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: toast.tone === 'error' ? 'var(--danger)' : 'var(--accent)',
              color: 'var(--text-primary)',
            }}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
