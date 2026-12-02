import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';

const TroveContext = createContext(null);

export function TroveProvider({ children }) {
  const [activeSection, setActiveSection] = useState('today');
  const [theme, setTheme] = useState(() => localStorage.getItem('trove-theme') || 'dark');
  const [dashboard, setDashboard] = useState(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [dataRevision, setDataRevision] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('trove-theme', theme);
  }, [theme]);

  const showToast = useCallback((message, tone = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const refreshDashboard = useCallback(async () => {
    try {
      const data = await api.get('/api/dashboard');
      setDashboard(data);
    } catch (err) {
      console.error('Dashboard fetch failed:', err);
    } finally {
      setLoadingDashboard(false);
    }
  }, []);

  const notifyMutation = useCallback(
    async (toastMsg) => {
      setDataRevision((r) => r + 1);
      await refreshDashboard();
      if (toastMsg) showToast(toastMsg);
    },
    [refreshDashboard, showToast]
  );

  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard]);

  useEffect(() => {
    const handleKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setQuickCaptureOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <TroveContext.Provider
      value={{
        activeSection,
        setActiveSection,
        theme,
        toggleTheme,
        dashboard,
        loadingDashboard,
        refreshDashboard,
        notifyMutation,
        dataRevision,
        searchOpen,
        setSearchOpen,
        quickCaptureOpen,
        setQuickCaptureOpen,
        toast,
        showToast,
      }}
    >
      {children}
    </TroveContext.Provider>
  );
}

export function useTrove() {
  const ctx = useContext(TroveContext);
  if (!ctx) throw new Error('useTrove must be used inside TroveProvider');
  return ctx;
}
