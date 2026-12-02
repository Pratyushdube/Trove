import { useEffect, useState } from 'react';
import { Search, ArrowRight, X } from 'lucide-react';
import { api } from '../api/client.js';
import { useTrove } from '../context/TroveContext.jsx';

export function CommandSearch() {
  const { searchOpen, setSearchOpen, setActiveSection } = useTrove();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchOpen) {
      setQuery('');
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      if (!query.trim()) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const res = await api.get(`/api/search?q=${encodeURIComponent(query.trim())}`);
        setResults(res.results || []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  const jumpTo = (section) => {
    setActiveSection(section);
    setSearchOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-24 px-3 bg-black/65 backdrop-blur-sm"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-xl vault-card overflow-hidden shadow-2xl"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-3 px-4 py-3.5 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rules, wishlist, PAN/resume, sales, calendar, or vault..."
            className="w-full bg-transparent outline-none text-sm sm:text-base"
            style={{ color: 'var(--text-primary)' }}
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {!query.trim() && (
            <div className="p-4 text-xs sm:text-sm space-y-2" style={{ color: 'var(--text-secondary)' }}>
              <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Quick Jump
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  ['today', 'Today Overview'],
                  ['finance', 'Finance Rules'],
                  ['lifestyle', 'Wishlist & Budget'],
                  ['budget', 'Money Dial'],
                  ['career', 'Career & Docs'],
                  ['sales', 'Sales Calendar'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => jumpTo(id)}
                    className="vault-card-elevated px-3 py-2 text-left text-xs font-medium hover:opacity-90 cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {query.trim() && loading && (
            <div className="p-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Searching your vault...
            </div>
          )}

          {query.trim() && !loading && results.length === 0 && (
            <div className="p-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No items matched "{query}".
            </div>
          )}

          {results.map((item) => (
            <button
              key={`${item.type}-${item.id}`}
              type="button"
              onClick={() => jumpTo(item.section)}
              className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left hover:opacity-90 transition cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    {item.type}
                  </span>
                  <span className="font-medium text-sm truncate">{item.title}</span>
                </div>
                {item.subtitle && (
                  <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {item.subtitle}
                  </p>
                )}
              </div>
              <ArrowRight className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
