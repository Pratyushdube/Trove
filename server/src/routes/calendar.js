import express from 'express';
import { dataStore } from '../services/dataStore.js';
import { parseIcsCalendar } from '../utils/icsParser.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const [events, settingsList] = await Promise.all([
      dataStore.list('calendarEvents', {}, { startAt: 1 }),
      dataStore.list('syncSettings'),
    ]);
    const syncSettings = settingsList[0] || {
      googleCalendarIcsUrl: '',
      googleCalendarConnected: false,
      lastSyncedAt: null,
      lastSyncCount: 0,
    };
    res.json({
      events,
      syncSettings: {
        ...syncSettings,
        oauthEnvConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, startAt } = req.body;
    if (!title?.trim() || !startAt) {
      return res.status(400).json({ error: 'Title and startAt date/time are required.' });
    }
    const created = await dataStore.create('calendarEvents', {
      title: title.trim(),
      description: req.body.description || '',
      eventType: req.body.eventType || 'task',
      startAt: new Date(startAt).toISOString(),
      endAt: req.body.endAt ? new Date(req.body.endAt).toISOString() : null,
      allDay: Boolean(req.body.allDay),
      priority: req.body.priority || 'medium',
      completed: Boolean(req.body.completed),
      showCountdown: req.body.showCountdown !== undefined ? Boolean(req.body.showCountdown) : true,
      checklist: Array.isArray(req.body.checklist) ? req.body.checklist : [],
      source: req.body.source || 'local',
      externalId: req.body.externalId || '',
      category: req.body.category || 'Personal',
      pinned: Boolean(req.body.pinned),
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const updated = await dataStore.updateById('calendarEvents', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Calendar event not found.' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await dataStore.deleteById('calendarEvents', req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Calendar event not found.' });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

router.post('/sync/ics', async (req, res, next) => {
  try {
    const { icsUrl, icsContent } = req.body;
    let rawIcs = icsContent || '';

    if (icsUrl && !rawIcs) {
      const trimmed = icsUrl.trim();
      if (!/^https?:\/\//i.test(trimmed)) {
        return res.status(400).json({ error: 'Valid http/https Google iCal URL is required.' });
      }
      const response = await fetch(trimmed);
      if (!response.ok) {
        return res.status(400).json({ error: `Failed to fetch iCal feed (${response.status}).` });
      }
      rawIcs = await response.text();
    }

    if (!rawIcs.includes('BEGIN:VCALENDAR')) {
      return res.status(400).json({ error: 'Invalid .ics calendar data.' });
    }

    const parsedEvents = parseIcsCalendar(rawIcs);
    await dataStore.deleteMany('calendarEvents', { source: 'google_ics' });
    const inserted = await dataStore.insertMany('calendarEvents', parsedEvents);

    const savedSettings = await dataStore.upsertOne(
      'syncSettings',
      { settingsKey: 'primary' },
      {
        settingsKey: 'primary',
        googleCalendarIcsUrl: icsUrl || '',
        googleCalendarConnected: true,
        lastSyncedAt: new Date().toISOString(),
        lastSyncCount: inserted.length,
      }
    );

    res.json({
      importedCount: inserted.length,
      events: inserted,
      syncSettings: savedSettings,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
