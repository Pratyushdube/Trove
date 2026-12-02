import { useCallback, useEffect, useState } from 'react';
import { Archive, ExternalLink, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { useTrove } from '../context/TroveContext.jsx';
import { Modal } from '../components/Modal.jsx';

const KINDS = ['note', 'checklist', 'link', 'snippet', 'reference'];

export function VaultBoxPage() {
  const { dataRevision, notifyMutation, showToast } = useTrove();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    kind: 'note',
    category: 'General',
    content: '',
    url: '',
    tags: '',
    checklistText: '',
    pinned: false,
  });

  const loadVault = useCallback(async () => {
    try {
      const res = await api.get('/api/vault');
      setItems(res);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadVault();
  }, [loadVault, dataRevision]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const checklist =
        form.kind === 'checklist'
          ? form.checklistText
              .split('\n')
              .map((t) => t.trim())
              .filter(Boolean)
              .map((text) => ({ text, done: false }))
          : [];

      await api.post('/api/vault', {
        title: form.title,
        kind: form.kind,
        category: form.category || 'General',
        content: form.content,
        url: form.url,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        checklist,
        pinned: form.pinned,
      });

      setModalOpen(false);
      setForm({
        title: '',
        kind: 'note',
        category: 'General',
        content: '',
        url: '',
        tags: '',
        checklistText: '',
        pinned: false,
      });
      await loadVault();
      await notifyMutation('Stored in Vault Box');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleChecklist = async (item, idx) => {
    const nextList = (item.checklist || []).map((c, i) => (i === idx ? { ...c, done: !c.done } : c));
    try {
      await api.patch(`/api/vault/${item._id}`, { checklist: nextList });
      await loadVault();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const togglePin = async (item) => {
    try {
      await api.patch(`/api/vault/${item._id}`, { pinned: !item.pinned });
      await loadVault();
      await notifyMutation(item.pinned ? 'Unpinned' : 'Pinned to Today');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteItem = async (id) => {
    try {
      await api.delete(`/api/vault/${id}`);
      await loadVault();
      await notifyMutation('Removed from Vault Box');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filtered = items.filter((item) => {
    const q = search.toLowerCase();
    return (
      !q ||
      item.title.toLowerCase().includes(q) ||
      (item.content || '').toLowerCase().includes(q) ||
      (item.category || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Vault Box</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Store anything else — personal checklists, quick references, snippets, serial numbers, or bookmarks.
          </p>
        </div>

        <button type="button" onClick={() => setModalOpen(true)} className="vault-btn-primary text-xs sm:text-sm">
          <Plus className="w-4 h-4" />
          Store Anything
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
        <input
          className="vault-input pl-9"
          placeholder="Search notes, checklists, tags..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="vault-card p-8 text-center md:col-span-3" style={{ color: 'var(--text-muted)' }}>
            <Archive className="w-6 h-6 mx-auto mb-2 opacity-60" />
            Nothing stored yet matching your filter.
          </div>
        ) : (
          filtered.map((item) => (
            <article key={item._id} className="vault-card p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                    >
                      {item.kind}
                    </span>
                    <span
                      className="text-[11px] px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
                    >
                      {item.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePin(item)}
                      className="p-1.5 rounded-lg cursor-pointer"
                      style={{ color: item.pinned ? 'var(--accent)' : 'var(--text-muted)' }}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteItem(item._id)}
                      className="p-1.5 rounded-lg cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="text-base font-bold mt-2.5">{item.title}</h3>
                {item.content && (
                  <p className="text-xs sm:text-sm mt-1.5 whitespace-pre-line" style={{ color: 'var(--text-secondary)' }}>
                    {item.content}
                  </p>
                )}

                {item.checklist?.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {item.checklist.map((c, idx) => (
                      <label key={idx} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(c.done)}
                          onChange={() => toggleChecklist(item, idx)}
                        />
                        <span className={c.done ? 'line-through opacity-60' : ''}>{c.text}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold inline-flex items-center gap-1 pt-2 border-t"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent)' }}
                >
                  Open Link <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </article>
          ))
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add to Vault Box">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                className="vault-input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Kind</label>
              <select
                className="vault-input"
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value })}
              >
                {KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <input
                className="vault-input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Link (optional)</label>
              <input
                className="vault-input"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="https://..."
              />
            </div>
          </div>

          {form.kind === 'checklist' ? (
            <div>
              <label className="block text-xs font-medium mb-1">Checklist items (one per line)</label>
              <textarea
                rows={4}
                className="vault-input"
                value={form.checklistText}
                onChange={(e) => setForm({ ...form, checklistText: e.target.value })}
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium mb-1">Content / Snippet</label>
              <textarea
                rows={4}
                className="vault-input"
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
              />
            </div>
          )}

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
            />
            <span>Pin to Today homescreen</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="vault-btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="vault-btn-primary">
              Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
