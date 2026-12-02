import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useTrove } from '../context/TroveContext.jsx';
import { Modal } from '../components/Modal.jsx';
import { formatMonthDay, getCountdownInfo } from '../utils/formatters.js';

export function CalendarPage() {
  const { dataRevision, notifyMutation, showToast } = useTrove();
  const [events, setEvents] = useState([]);
  const [syncSettings, setSyncSettings] = useState({});
  const [viewMode, setViewMode] = useState('agenda'); // 'agenda' | 'month'
  const [showCompleted, setShowCompleted] = useState(false);

  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [icsUrl, setIcsUrl] = useState('');
  const [icsContent, setIcsContent] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    eventType: 'countdown',
    startAt: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 16),
    priority: 'medium',
    category: 'Personal',
    showCountdown: true,
    checklistText: '',
  });

  const loadCalendar = useCallback(async () => {
    try {
      const res = await api.get('/api/calendar');
      setEvents(res.events || []);
      setSyncSettings(res.syncSettings || {});
      if (res.syncSettings?.googleCalendarIcsUrl) {
        setIcsUrl(res.syncSettings.googleCalendarIcsUrl);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar, dataRevision]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const checklist = form.checklistText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((text) => ({ text, done: false }));

      await api.post('/api/calendar', {
        ...form,
        checklist,
      });
      setModalOpen(false);
      setForm({
        title: '',
        description: '',
        eventType: 'countdown',
        startAt: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 16),
        priority: 'medium',
        category: 'Personal',
        showCountdown: true,
        checklistText: '',
      });
      await loadCalendar();
      await notifyMutation('Reminder & countdown added');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleComplete = async (ev) => {
    try {
      await api.patch(`/api/calendar/${ev._id}`, { completed: !ev.completed });
      await loadCalendar();
      await notifyMutation(ev.completed ? 'Marked active' : 'Completed!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleChecklistItem = async (ev, idx) => {
    const nextChecklist = (ev.checklist || []).map((item, i) =>
      i === idx ? { ...item, done: !item.done } : item
    );
    try {
      await api.patch(`/api/calendar/${ev._id}`, { checklist: nextChecklist });
      await loadCalendar();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteEvent = async (id) => {
    try {
      await api.delete(`/api/calendar/${id}`);
      await loadCalendar();
      await notifyMutation('Deleted calendar item');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleIcsSync = async (e) => {
    e.preventDefault();
    setSyncing(true);
    try {
      const res = await api.post('/api/calendar/sync/ics', { icsUrl, icsContent });
      setSyncModalOpen(false);
      setIcsContent('');
      await loadCalendar();
      await notifyMutation(`Synced ${res.importedCount} event(s) from Google Calendar`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const visibleEvents = events.filter((e) => showCompleted || !e.completed);
  const activeCountdowns = events.filter((e) => !e.completed && e.showCountdown).slice(0, 4);

  // Month grid math
  const monthGrid = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvents = visibleEvents.filter((ev) => {
        const dt = new Date(ev.startAt);
        return dt.getFullYear() === year && dt.getMonth() === month && dt.getDate() === d;
      });
      cells.push({ day: d, dateStr, dayEvents });
    }
    return cells;
  }, [cursorDate, visibleEvents]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Calendar & Countdowns</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Track tasks, prep checklists, live countdowns, and sync your Google Calendar.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setSyncModalOpen(true)} className="vault-btn-ghost text-xs sm:text-sm">
            <RefreshCw className="w-4 h-4" />
            Google Calendar Sync
          </button>
          <button type="button" onClick={() => setModalOpen(true)} className="vault-btn-primary text-xs sm:text-sm">
            <Plus className="w-4 h-4" />
            Add Reminder / Countdown
          </button>
        </div>
      </div>

      {/* Active Countdowns Hero Strip */}
      {activeCountdowns.length > 0 && (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {activeCountdowns.map((ev) => {
            const cd = getCountdownInfo(ev.startAt);
            const prepDone = (ev.checklist || []).filter((c) => c.done).length;
            return (
              <div key={ev._id} className="vault-card p-4 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs font-extrabold font-mono-num px-2.5 py-1 rounded-lg"
                    style={{
                      backgroundColor: cd.isOverdue ? 'rgba(251, 113, 133, 0.16)' : 'var(--accent-soft)',
                      color: cd.isOverdue ? 'var(--danger)' : 'var(--accent)',
                    }}
                  >
                    {cd.badge}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {formatMonthDay(ev.startAt)}
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-sm line-clamp-1">{ev.title}</h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {cd.label}
                    {ev.checklist?.length > 0 ? ` · Prep ${prepDone}/${ev.checklist.length}` : ''}
                  </p>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => setViewMode('agenda')}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={
              viewMode === 'agenda'
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            Agenda & Prep Lists
          </button>
          <button
            type="button"
            onClick={() => setViewMode('month')}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={
              viewMode === 'month'
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            Month Grid
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
          <input type="checkbox" checked={showCompleted} onChange={(e) => setShowCompleted(e.target.checked)} />
          Show completed
        </label>
      </div>

      {/* Agenda View */}
      {viewMode === 'agenda' ? (
        <div className="space-y-3">
          {visibleEvents.length === 0 ? (
            <div className="vault-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No active tasks or events.
            </div>
          ) : (
            visibleEvents.map((ev) => {
              const cd = getCountdownInfo(ev.startAt);
              return (
                <article key={ev._id} className="vault-card p-4 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleComplete(ev)}
                        className="mt-0.5 cursor-pointer shrink-0"
                        style={{ color: ev.completed ? 'var(--success)' : 'var(--text-muted)' }}
                      >
                        <CheckCircle2 className="w-5 h-5" />
                      </button>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className={`text-base font-bold ${ev.completed ? 'line-through opacity-60' : ''}`}>
                            {ev.title}
                          </h3>
                          {ev.source !== 'local' && (
                            <span
                              className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full"
                              style={{ backgroundColor: 'rgba(96, 165, 250, 0.14)', color: 'var(--info)' }}
                            >
                              Google Synced
                            </span>
                          )}
                        </div>
                        <div className="text-xs flex flex-wrap items-center gap-2 mt-1" style={{ color: 'var(--text-secondary)' }}>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(ev.startAt).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: ev.allDay ? undefined : '2-digit',
                              minute: ev.allDay ? undefined : '2-digit',
                            })}
                          </span>
                          <span>·</span>
                          <span>{ev.category}</span>
                        </div>
                        {ev.description && (
                          <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                            {ev.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!ev.completed && ev.showCountdown && (
                        <span
                          className="text-xs font-bold font-mono-num px-2.5 py-1 rounded-lg"
                          style={{
                            backgroundColor: cd.isOverdue ? 'rgba(251, 113, 133, 0.16)' : 'var(--accent-soft)',
                            color: cd.isOverdue ? 'var(--danger)' : 'var(--accent)',
                          }}
                        >
                          {cd.badge}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteEvent(ev._id)}
                        className="p-1.5 rounded-lg cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {ev.checklist?.length > 0 && (
                    <div className="pl-8 space-y-1.5">
                      {ev.checklist.map((item, idx) => (
                        <label
                          key={idx}
                          className="flex items-center gap-2 text-xs cursor-pointer"
                          style={{ color: item.done ? 'var(--text-muted)' : 'var(--text-secondary)' }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(item.done)}
                            onChange={() => toggleChecklistItem(ev, idx)}
                          />
                          <span className={item.done ? 'line-through' : ''}>{item.text}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      ) : (
        /* Month Grid View */
        <section className="vault-card p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              {cursorDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </h2>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() - 1, 1))}
                className="p-2 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() + 1, 1))}
                className="p-2 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {monthGrid.map((cell, idx) =>
              !cell ? (
                <div key={`empty-${idx}`} className="min-h-14 sm:min-h-24 rounded-xl opacity-30" />
              ) : (
                <div
                  key={cell.dateStr}
                  className="min-h-14 sm:min-h-24 p-1.5 rounded-xl border flex flex-col gap-1"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                >
                  <span className="text-xs font-bold font-mono-num">{cell.day}</span>
                  {cell.dayEvents.slice(0, 2).map((ev) => (
                    <div
                      key={ev._id}
                      className="text-[10px] px-1.5 py-0.5 rounded truncate font-semibold"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                      title={ev.title}
                    >
                      {ev.title}
                    </div>
                  ))}
                  {cell.dayEvents.length > 2 && (
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      +{cell.dayEvents.length - 2} more
                    </span>
                  )}
                </div>
              )
            )}
          </div>
        </section>
      )}

      {/* Add Event Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Task, Reminder or Countdown">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Title</label>
            <input
              className="vault-input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Date & Time</label>
              <input
                type="datetime-local"
                className="vault-input"
                value={form.startAt}
                onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <input
                className="vault-input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Prep Checklist (one item per line)</label>
            <textarea
              rows={3}
              className="vault-input"
              value={form.checklistText}
              onChange={(e) => setForm({ ...form, checklistText: e.target.value })}
              placeholder="Book tickets&#10;Download boarding pass"
            />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.showCountdown}
              onChange={(e) => setForm({ ...form, showCountdown: e.target.checked })}
            />
            <span>Show live countdown badge</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="vault-btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="vault-btn-primary">
              Save Event
            </button>
          </div>
        </form>
      </Modal>

      {/* Google Calendar Sync Modal */}
      <Modal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        title="Google Calendar Sync"
        subtitle="Sync via Google Calendar's private iCal (.ics) address today, or plug in OAuth credentials later."
      >
        <form onSubmit={handleIcsSync} className="space-y-4">
          <div className="vault-card-elevated p-3 text-xs space-y-1" style={{ color: 'var(--text-secondary)' }}>
            <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
              How to connect Google Calendar in 30 seconds:
            </div>
            <p>
              In Google Calendar → Settings → Your Calendar → <strong>Integrate calendar</strong> → copy{' '}
              <em>Secret address in iCal format</em> (<code>.ics</code>) and paste below.
            </p>
            {syncSettings.lastSyncedAt && (
              <p style={{ color: 'var(--success)' }}>
                Last synced {syncSettings.lastSyncCount || 0} events on{' '}
                {new Date(syncSettings.lastSyncedAt).toLocaleString()}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Google Calendar Secret iCal URL (.ics)</label>
            <input
              className="vault-input"
              value={icsUrl}
              onChange={(e) => setIcsUrl(e.target.value)}
              placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Or paste raw .ics file contents</label>
            <textarea
              rows={4}
              className="vault-input font-mono-num text-xs"
              value={icsContent}
              onChange={(e) => setIcsContent(e.target.value)}
              placeholder="BEGIN:VCALENDAR..."
            />
          </div>

          <div
            className="p-3 rounded-xl border text-xs"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            OAuth 2.0 Two-Way Sync Status:{' '}
            <strong>{syncSettings.oauthEnvConfigured ? 'Configured in .env' : 'Ready for Phase 2 (set GOOGLE_CLIENT_ID in server/.env)'}</strong>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="vault-btn-ghost" onClick={() => setSyncModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="vault-btn-primary" disabled={syncing}>
              {syncing ? 'Syncing...' : 'Sync Calendar'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
