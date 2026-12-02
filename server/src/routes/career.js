import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { dataStore } from '../services/dataStore.js';
import { buildDriveLinks } from '../utils/driveHelper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const router = express.Router();

const uploadDir = path.resolve(__dirname, '../../uploads');
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (err) {
      cb(err);
    }
  },
  filename: (req, file, cb) => {
    const safeBase = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeBase}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
});

function enrichDoc(doc) {
  return {
    ...doc,
    driveLinks: buildDriveLinks(doc.driveUrl),
  };
}

router.get('/', async (req, res, next) => {
  try {
    const docs = await dataStore.list('careerDocuments', {}, { isPrimaryResume: -1, pinned: -1, updatedAt: -1 });
    res.json(docs.map(enrichDoc));
  } catch (err) {
    next(err);
  }
});

router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    const { title } = req.body;
    if (!title?.trim()) {
      return res.status(400).json({ error: 'Document title is required.' });
    }

    const isPrimaryResume = req.body.isPrimaryResume === true || req.body.isPrimaryResume === 'true';
    if (isPrimaryResume) {
      const allDocs = await dataStore.list('careerDocuments');
      await Promise.all(
        allDocs
          .filter((d) => d.isPrimaryResume)
          .map((d) => dataStore.updateById('careerDocuments', d._id, { isPrimaryResume: false }))
      );
    }

    const tags = Array.isArray(req.body.tags)
      ? req.body.tags
      : typeof req.body.tags === 'string'
        ? req.body.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [];

    const created = await dataStore.create('careerDocuments', {
      title: title.trim(),
      docType: req.body.docType || 'other',
      categoryLabel: req.body.categoryLabel || '',
      docNumberMasked: req.body.docNumberMasked || '',
      docNumberFull: req.body.docNumberFull || '',
      driveUrl: req.body.driveUrl || '',
      fileUrl: req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl || '',
      fileName: req.file ? req.file.originalname : req.body.fileName || '',
      fileSize: req.file ? req.file.size : Number(req.body.fileSize || 0),
      mimeType: req.file ? req.file.mimetype : req.body.mimeType || '',
      version: req.body.version || 'v1.0',
      isPrimaryResume,
      tags,
      notes: req.body.notes || '',
      pinned: req.body.pinned === true || req.body.pinned === 'true',
    });

    res.status(201).json(enrichDoc(created));
  } catch (err) {
    next(err);
  }
});

router.post('/:id/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file attached.' });
    const existing = await dataStore.findById('careerDocuments', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Document not found.' });

    const updated = await dataStore.updateById('careerDocuments', req.params.id, {
      fileUrl: `/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
    });
    res.json(enrichDoc(updated));
  } catch (err) {
    next(err);
  }
});

router.get('/:id/download', async (req, res, next) => {
  try {
    const doc = await dataStore.findById('careerDocuments', req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });

    if (doc.fileUrl && doc.fileUrl.startsWith('/uploads/')) {
      const fileNameOnDisk = path.basename(doc.fileUrl);
      const resolved = path.resolve(uploadDir, fileNameOnDisk);
      if (!resolved.startsWith(uploadDir)) {
        return res.status(400).json({ error: 'Invalid file path.' });
      }
      return res.download(resolved, doc.fileName || fileNameOnDisk);
    }

    if (doc.driveUrl) {
      const links = buildDriveLinks(doc.driveUrl);
      return res.redirect(links.directDownloadUrl);
    }

    return res.status(404).json({ error: 'No downloadable file or Drive link attached.' });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    if (req.body.isPrimaryResume === true) {
      const allDocs = await dataStore.list('careerDocuments');
      await Promise.all(
        allDocs
          .filter((d) => d.isPrimaryResume && String(d._id) !== String(req.params.id))
          .map((d) => dataStore.updateById('careerDocuments', d._id, { isPrimaryResume: false }))
      );
    }
    const updated = await dataStore.updateById('careerDocuments', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Document not found.' });
    res.json(enrichDoc(updated));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await dataStore.deleteById('careerDocuments', req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Document not found.' });

    if (deleted.fileUrl && deleted.fileUrl.startsWith('/uploads/')) {
      const filePath = path.resolve(uploadDir, path.basename(deleted.fileUrl));
      if (filePath.startsWith(uploadDir)) {
        await fs.unlink(filePath).catch(() => {});
      }
    }
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
