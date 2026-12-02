import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBudgetInsights } from '../src/utils/budgetEngine.js';
import { extractSalesFromText } from '../src/utils/salesExtractor.js';
import { parseIcsCalendar } from '../src/utils/icsParser.js';
import { buildDriveLinks } from '../src/utils/driveHelper.js';

test('budgetEngine computes income-based allowance, rollover, and flags underspending/overspending', () => {
  const refDate = new Date('2026-11-24T10:00:00Z'); // late in month -> underspending detection active
  const config = {
    currency: '₹',
    mode: 'income_percentage',
    monthlyIncome: 100000,
    needsPct: 50,
    investmentsPct: 30,
    lifestylePct: 20,
    wishlistShareOfLifestylePct: 50, // base allowance = 10,000
    minUtilizationPct: 65,
    softWarningPct: 85,
    hardCapPct: 100,
    allowRollover: true,
    maxRolloverPct: 20,
    previousMonthUnused: 5000, // capped at 20% of 10k = 2000 -> effective 12,000
    bigTicketThreshold: 5000,
    targetSaleDiscountPct: 20,
  };

  // Case 1: Underspending
  const lowItems = [
    { _id: '1', name: 'Desk Lamp', price: 2000, status: 'purchased', purchasedAt: '2026-11-05T10:00:00Z', category: 'Home', priority: 'want' },
    { _id: '2', name: 'Leather Wallet', price: 3000, status: 'wishlist', category: 'Apparel', priority: 'must_have' },
  ];
  const under = computeBudgetInsights(config, lowItems, [], refDate);
  assert.equal(under.allocations.baseAllowance, 10000);
  assert.equal(under.allocations.rolloverBonus, 2000);
  assert.equal(under.allocations.effectiveAllowance, 12000);
  assert.equal(under.status, 'underspending');
  assert.ok(under.insights.some((i) => i.type === 'opportunity' && i.detail.includes('Leather Wallet')));

  // Case 2: Over budget
  const highItems = [
    { _id: '1', name: 'Phone', price: 15000, status: 'planned', plannedMonth: '2026-11', category: 'Tech', priority: 'want' },
  ];
  const over = computeBudgetInsights(config, highItems, [], refDate);
  assert.equal(over.status, 'over_budget');
  assert.ok(over.insights.some((i) => i.type === 'warning'));
});

test('salesExtractor parses brands, dates, and discount percentages from blog text', () => {
  const sampleBlog = `
    Myntra End of Reason Sale is expected Dec 5 - Dec 11, 2026 with 40-70% off on Nike & footwear.
    Amazon Great Electronics Days runs December 15, 2026 to December 20, 2026 offering up to 35% off on audio.
  `;
  const drafts = extractSalesFromText(sampleBlog, 'https://example.com/blog', new Date('2026-11-28T00:00:00Z'));
  assert.equal(drafts.length, 2);
  assert.equal(drafts[0].brandOrMarketplace, 'Myntra');
  assert.equal(drafts[0].maxDiscountPct, 70);
  assert.equal(drafts[1].brandOrMarketplace, 'Amazon');
  assert.equal(drafts[1].maxDiscountPct, 35);
});

test('icsParser parses standard Google Calendar VEVENT entries', () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'UID:abc-123@google.com',
    'SUMMARY:System Design Interview',
    'DESCRIPTION:Zoom round 2\\, review notes',
    'DTSTART:20261205T090000Z',
    'DTEND:20261205T100000Z',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const events = parseIcsCalendar(ics);
  assert.equal(events.length, 1);
  assert.equal(events[0].title, 'System Design Interview');
  assert.equal(events[0].description, 'Zoom round 2, review notes');
  assert.equal(events[0].source, 'google_ics');
  assert.equal(events[0].externalId, 'abc-123@google.com');
});

test('buildDriveLinks converts Google Drive view links into direct download links', () => {
  const result = buildDriveLinks('https://drive.google.com/file/d/1AbCDefGhIjkLmNoP/view?usp=sharing');
  assert.equal(result.isGoogleDrive, true);
  assert.equal(result.directDownloadUrl, 'https://drive.google.com/uc?export=download&id=1AbCDefGhIjkLmNoP');
});
