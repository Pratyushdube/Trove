function unfoldIcsLines(raw) {
  return raw.replace(/\r?\n[ \t]/g, '');
}

function parseIcsDate(value) {
  if (!value) return null;
  const cleaned = value.trim();

  // YYYYMMDD (all-day)
  if (/^\d{8}$/.test(cleaned)) {
    const year = Number(cleaned.slice(0, 4));
    const month = Number(cleaned.slice(4, 6)) - 1;
    const day = Number(cleaned.slice(6, 8));
    return { date: new Date(year, month, day), allDay: true };
  }

  // YYYYMMDDTHHMMSSZ or YYYYMMDDTHHMMSS
  const dtMatch = cleaned.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (dtMatch) {
    const [, y, m, d, hh, mm, ss, z] = dtMatch;
    const date = z
      ? new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss)))
      : new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    return { date, allDay: false };
  }

  const parsed = new Date(cleaned);
  return Number.isNaN(parsed.getTime()) ? null : { date: parsed, allDay: false };
}

function unescapeIcsText(str = '') {
  return str
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

export function parseIcsCalendar(rawIcs = '') {
  const unfolded = unfoldIcsLines(String(rawIcs));
  const lines = unfolded.split(/\r?\n/);

  const events = [];
  let current = null;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      current = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      if (current && current.title && current.startAt) {
        events.push({
          title: current.title,
          description: current.description || '',
          eventType: 'event',
          startAt: current.startAt,
          endAt: current.endAt || null,
          allDay: Boolean(current.allDay),
          priority: 'medium',
          completed: false,
          showCountdown: true,
          checklist: [],
          source: 'google_ics',
          externalId: current.uid || `${current.title}-${current.startAt}`,
          category: current.category || 'Google Calendar',
          pinned: false,
        });
      }
      current = null;
      continue;
    }

    if (!current) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const keyPart = line.slice(0, colonIdx).split(';')[0].toUpperCase();
    const val = line.slice(colonIdx + 1);

    if (keyPart === 'SUMMARY') current.title = unescapeIcsText(val);
    else if (keyPart === 'DESCRIPTION') current.description = unescapeIcsText(val);
    else if (keyPart === 'UID') current.uid = val.trim();
    else if (keyPart === 'CATEGORIES') current.category = unescapeIcsText(val.split(',')[0]);
    else if (keyPart === 'DTSTART') {
      const parsed = parseIcsDate(val);
      if (parsed) {
        current.startAt = parsed.date.toISOString();
        current.allDay = parsed.allDay;
      }
    } else if (keyPart === 'DTEND') {
      const parsed = parseIcsDate(val);
      if (parsed) {
        current.endAt = parsed.date.toISOString();
      }
    }
  }

  return events;
}
