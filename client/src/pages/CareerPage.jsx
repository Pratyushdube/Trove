import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Pin,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useTrove } from '../context/TroveContext.jsx';
import { Modal } from '../components/Modal.jsx';
import { formatShortDate } from '../utils/formatters.js';

const DOC_TYPES = [
  { id: 'all', label: 'All Docs' },
  { id: 'resume', label: 'Resume' },
  { id: 'identity', label: 'Identity (PAN / Aadhaar)' },
  { id: 'tax', label: 'Tax' },
  { id: 'education', label: 'Education' },
  { id: 'offer', label: 'Offers' },
  { id: 'certification', label: 'Certifications' },
  { id: 'other', label: 'Other' },
];

export function CareerPage() {
  const { dataRevision, notifyMutation, showToast } = useTrove();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all');
  const [revealedIds, setRevealedIds] = useState({});
  const [copiedId, setCopiedId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    docType: 'identity',
    categoryLabel: '',
    docNumberMasked: '',
    docNumberFull: '',
    driveUrl: '',
    version: 'v1.0',
    isPrimaryResume: false,
    tags: '',
    notes: '',
    pinned: false,
  });

  const loadDocs = useCallback(async () => {
    try {
      const res = await api.get('/api/career');
      setDocs(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs, dataRevision]);

  const primaryResume = docs.find((d) => d.isPrimaryResume) || docs.find((d) => d.docType === 'resume');

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (selectedFile) fd.append('file', selectedFile);
      await api.upload('/api/career', fd);
      setModalOpen(false);
      setSelectedFile(null);
      setForm({
        title: '',
        docType: 'identity',
        categoryLabel: '',
        docNumberMasked: '',
        docNumberFull: '',
        driveUrl: '',
        version: 'v1.0',
        isPrimaryResume: false,
        tags: '',
        notes: '',
        pinned: false,
      });
      await loadDocs();
      await notifyMutation('Document stored in Career Vault');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickFileReplace = async (docId, file) => {
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.upload(`/api/career/${docId}/upload`, fd);
      await loadDocs();
      await notifyMutation('File uploaded and linked');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const togglePin = async (doc) => {
    try {
      await api.patch(`/api/career/${doc._id}`, { pinned: !doc.pinned });
      await loadDocs();
      await notifyMutation(doc.pinned ? 'Unpinned' : 'Pinned to homescreen');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const setPrimary = async (doc) => {
    try {
      await api.patch(`/api/career/${doc._id}`, { isPrimaryResume: true });
      await loadDocs();
      await notifyMutation(`Set "${doc.title}" as primary resume`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteDoc = async (id) => {
    try {
      await api.delete(`/api/career/${id}`);
      await loadDocs();
      await notifyMutation('Document removed');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const copyValue = async (id, text) => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 1600);
  };

  const filteredDocs = docs.filter((d) => typeFilter === 'all' || d.docType === typeFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Career & Document Vault</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Keep your latest resume, PAN, Aadhaar, tax records, and Google Drive links 1 click away on desktop or mobile.
          </p>
        </div>

        <button type="button" onClick={() => setModalOpen(true)} className="vault-btn-primary text-xs sm:text-sm">
          <Plus className="w-4 h-4" />
          Add Document / Resume
        </button>
      </div>

      {/* Primary Resume Hero Card */}
      {primaryResume && (
        <section className="vault-card p-5 border flex flex-col md:flex-row md:items-center justify-between gap-4" style={{ borderColor: 'var(--accent)' }}>
          <div className="flex items-start gap-3.5">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  Active Primary Resume
                </span>
                <span className="text-xs font-mono-num" style={{ color: 'var(--text-muted)' }}>
                  {primaryResume.version} · Updated {formatShortDate(primaryResume.updatedAt)}
                </span>
              </div>
              <h2 className="text-lg font-bold mt-1.5">{primaryResume.title}</h2>
              {primaryResume.fileName ? (
                <p className="text-xs mt-0.5" style={{ color: 'var(--success)' }}>
                  Attached file: {primaryResume.fileName}
                </p>
              ) : (
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {primaryResume.notes || 'Upload a PDF directly or link your Google Drive copy.'}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(primaryResume.fileUrl || primaryResume.driveLinks?.isGoogleDrive) && (
              <a
                href={`/api/career/${primaryResume._id}/download`}
                className="vault-btn-primary text-xs"
              >
                <Download className="w-4 h-4" />
                Download Resume
              </a>
            )}
            {primaryResume.driveUrl && (
              <a
                href={primaryResume.driveLinks?.viewUrl || primaryResume.driveUrl}
                target="_blank"
                rel="noreferrer"
                className="vault-btn-ghost text-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Drive
              </a>
            )}
            <label className="vault-btn-ghost text-xs cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Upload PDF
              <input
                type="file"
                className="hidden"
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                onChange={(e) => handleQuickFileReplace(primaryResume._id, e.target.files?.[0])}
              />
            </label>
          </div>
        </section>
      )}

      {/* Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {DOC_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTypeFilter(t.id)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer border"
            style={
              typeFilter === t.id
                ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent)' }
                : { backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {!loading && filteredDocs.length === 0 ? (
          <div className="vault-card p-8 text-center md:col-span-3" style={{ color: 'var(--text-muted)' }}>
            No documents in this category yet.
          </div>
        ) : (
          filteredDocs.map((doc) => {
            const revealed = Boolean(revealedIds[doc._id]);
            const displayId = revealed
              ? doc.docNumberFull || doc.docNumberMasked
              : doc.docNumberMasked || (doc.docNumberFull ? '••••••••' : '');

            return (
              <article key={doc._id} className="vault-card p-4 sm:p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-full uppercase"
                        style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
                      >
                        {doc.categoryLabel || doc.docType}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => togglePin(doc)}
                        className="p-1.5 rounded-lg cursor-pointer"
                        style={{ color: doc.pinned ? 'var(--accent)' : 'var(--text-muted)' }}
                        title="Pin to Today"
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDoc(doc._id)}
                        className="p-1.5 rounded-lg cursor-pointer"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-base font-bold mt-2.5">{doc.title}</h3>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {doc.version && <span>{doc.version} · </span>}
                    <span>Updated {formatShortDate(doc.updatedAt)}</span>
                  </div>

                  {displayId && (
                    <div
                      className="mt-3 px-3 py-2 rounded-xl flex items-center justify-between gap-2"
                      style={{ backgroundColor: 'var(--bg-elevated)' }}
                    >
                      <span className="font-mono-num text-xs font-semibold truncate">{displayId}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {doc.docNumberFull && (
                          <button
                            type="button"
                            onClick={() => setRevealedIds((p) => ({ ...p, [doc._id]: !p[doc._id] }))}
                            className="p-1 rounded cursor-pointer"
                            style={{ color: 'var(--text-secondary)' }}
                            title={revealed ? 'Hide number' : 'Reveal number'}
                          >
                            {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => copyValue(doc._id, doc.docNumberFull || doc.docNumberMasked)}
                          className="p-1 rounded cursor-pointer"
                          style={{ color: 'var(--accent)' }}
                          title="Copy ID"
                        >
                          {copiedId === doc._id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {doc.notes && (
                    <p className="text-xs mt-2.5" style={{ color: 'var(--text-secondary)' }}>
                      {doc.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                  {(doc.fileUrl || doc.driveLinks?.isGoogleDrive) && (
                    <a
                      href={`/api/career/${doc._id}/download`}
                      className="text-xs font-semibold px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                    >
                      <Download className="w-3 h-3" /> Download
                    </a>
                  )}
                  {doc.driveUrl && (
                    <a
                      href={doc.driveLinks?.viewUrl || doc.driveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1"
                      style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
                    >
                      Drive <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <label
                    className="text-xs font-medium px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
                  >
                    <Upload className="w-3 h-3" /> {doc.fileUrl ? 'Replace' : 'Attach File'}
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => handleQuickFileReplace(doc._id, e.target.files?.[0])}
                    />
                  </label>
                  {doc.docType === 'resume' && !doc.isPrimaryResume && (
                    <button
                      type="button"
                      onClick={() => setPrimary(doc)}
                      className="text-xs font-medium px-2.5 py-1.5 rounded-lg cursor-pointer"
                      style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--accent)' }}
                    >
                      Set Primary
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Add Document Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Store Career or Identity Document"
        subtitle="Attach a local PDF/image directly and/or save a Google Drive link."
      >
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Document Title</label>
              <input
                className="vault-input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., PAN Card, 2026 Resume"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Document Type</label>
              <select
                className="vault-input"
                value={form.docType}
                onChange={(e) => setForm({ ...form, docType: e.target.value })}
              >
                {DOC_TYPES.filter((t) => t.id !== 'all').map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Masked Reference (shown by default)</label>
              <input
                className="vault-input font-mono-num"
                value={form.docNumberMasked}
                onChange={(e) => setForm({ ...form, docNumberMasked: e.target.value })}
                placeholder="e.g., •••• •••• 1234"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Full ID / Number (optional, hidden)</label>
              <input
                className="vault-input font-mono-num"
                value={form.docNumberFull}
                onChange={(e) => setForm({ ...form, docNumberFull: e.target.value })}
                placeholder="Revealed only when toggled"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Google Drive Link (optional)</label>
              <input
                className="vault-input"
                value={form.driveUrl}
                onChange={(e) => setForm({ ...form, driveUrl: e.target.value })}
                placeholder="https://drive.google.com/file/d/..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Version / Label</label>
              <input
                className="vault-input"
                value={form.version}
                onChange={(e) => setForm({ ...form, version: e.target.value })}
                placeholder="v1.0"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Upload File (PDF / Image / Doc, max 15MB)</label>
            <input
              type="file"
              className="vault-input"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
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

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-xs sm:text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
              />
              <span>Pin to Today homescreen</span>
            </label>
            {form.docType === 'resume' && (
              <label className="flex items-center gap-2 text-xs sm:text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPrimaryResume}
                  onChange={(e) => setForm({ ...form, isPrimaryResume: e.target.checked })}
                />
                <span>Set as Primary Resume</span>
              </label>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="vault-btn-ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="vault-btn-primary" disabled={saving}>
              {saving ? 'Storing...' : 'Store Document'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
