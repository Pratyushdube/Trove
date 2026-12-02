import { useState } from 'react';
import { api } from '../api/client.js';
import { useTrove } from '../context/TroveContext.jsx';
import { Modal } from './Modal.jsx';

const CAPTURE_MODES = [
  { id: 'vault', label: 'Vault Note' },
  { id: 'wishlist', label: 'Wishlist' },
  { id: 'rule', label: 'Finance Rule' },
  { id: 'link', label: 'Finance Link' },
  { id: 'event', label: 'Countdown / Task' },
];

export function QuickCaptureModal() {
  const { quickCaptureOpen, setQuickCaptureOpen, notifyMutation, showToast } = useTrove();
  const [mode, setMode] = useState('vault');
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('');
  const [url, setUrl] = useState('');
  const [price, setPrice] = useState('');
  const [dateVal, setDateVal] = useState(() => new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [pinned, setPinned] = useState(false);

  const resetForm = () => {
    setTitle('');
    setBody('');
    setCategory('');
    setUrl('');
    setPrice('');
    setPinned(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Please enter a title.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (mode === 'vault') {
        await api.post('/api/vault', {
          title,
          content: body,
          kind: url ? 'link' : 'note',
          category: category || 'General',
          url,
          pinned,
        });
      } else if (mode === 'wishlist') {
        await api.post('/api/lifestyle', {
          name: title,
          price: Number(price || 0),
          brand: category || '',
          category: 'Other',
          url,
          notes: body,
          status: 'wishlist',
          pinned,
        });
      } else if (mode === 'rule') {
        await api.post('/api/finance/rules', {
          title,
          formulaOrRule: body || title,
          category: category || 'Budgeting',
          pinned,
        });
      } else if (mode === 'link') {
        await api.post('/api/finance/links', {
          title,
          url: url || 'https://',
          category: category || 'Other',
          description: body,
          pinned,
        });
      } else if (mode === 'event') {
        await api.post('/api/calendar', {
          title,
          description: body,
          eventType: 'countdown',
          startAt: `${dateVal}T09:00:00`,
          showCountdown: true,
          category: category || 'Personal',
          pinned,
        });
      }
      await notifyMutation('Saved to your Trove vault');
      resetForm();
      setQuickCaptureOpen(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={quickCaptureOpen}
      onClose={() => setQuickCaptureOpen(false)}
      title="Quick Store to Vault"
      subtitle="Capture anything immediately without leaving your current view."
    >
      <div className="flex flex-wrap gap-1.5 mb-4">
        {CAPTURE_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition"
            style={
              mode === m.id
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                : { backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }
            }
          >
            {m.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            {mode === 'wishlist' ? 'Item Name' : 'Title'}
          </label>
          <input
            className="vault-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              mode === 'rule'
                ? 'e.g., 30% Home EMI Ceiling'
                : mode === 'wishlist'
                  ? 'e.g., Marshall Emberton II Speaker'
                  : 'Give it a clear name...'
            }
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              {mode === 'wishlist' ? 'Brand' : 'Category / Tag'}
            </label>
            <input
              className="vault-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder={mode === 'wishlist' ? 'e.g., Marshall' : 'e.g., Budgeting, Personal'}
            />
          </div>

          {mode === 'wishlist' && (
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Estimated Price
              </label>
              <input
                type="number"
                min="0"
                className="vault-input"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="14999"
                required
              />
            </div>
          )}

          {mode === 'event' && (
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Target Date
              </label>
              <input
                type="date"
                className="vault-input"
                value={dateVal}
                onChange={(e) => setDateVal(e.target.value)}
                required
              />
            </div>
          )}

          {(mode === 'link' || mode === 'vault' || mode === 'wishlist') && (
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Link / URL {mode === 'link' ? '' : '(optional)'}
              </label>
              <input
                className="vault-input"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                required={mode === 'link'}
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            {mode === 'rule' ? 'Rule Formula / Key Takeaway' : 'Notes / Content'}
          </label>
          <textarea
            rows={3}
            className="vault-input"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={mode === 'rule' ? 'Keep EMI <= 30% of net monthly pay' : 'Store details, snippets, or context...'}
          />
        </div>

        <label className="flex items-center gap-2 text-xs sm:text-sm cursor-pointer select-none">
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
          <span style={{ color: 'var(--text-secondary)' }}>Pin to Today homescreen</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="vault-btn-ghost" onClick={() => setQuickCaptureOpen(false)}>
            Cancel
          </button>
          <button type="submit" className="vault-btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Store in Vault'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
