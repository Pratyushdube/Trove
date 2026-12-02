const KNOWN_BRANDS = [
  'Amazon',
  'Flipkart',
  'Myntra',
  'Ajio',
  'Nykaa',
  'Tata Cliq',
  'Croma',
  'Reliance Digital',
  'Apple',
  'Samsung',
  'OnePlus',
  'Sony',
  'Nike',
  'Adidas',
  'Puma',
  'Uniqlo',
  'Zara',
  'H&M',
  'Decathlon',
  'IKEA',
  'Sephora',
  'Meesho',
  'Steam',
  'Flipkart Minutes',
  'Swiggy Instamart',
  'Blinkit',
];

const CATEGORY_KEYWORDS = {
  Tech: ['tech', 'electronics', 'laptop', 'phone', 'smartphone', 'audio', 'headphone', 'gadget', 'tv', 'appliance'],
  Apparel: ['fashion', 'apparel', 'clothing', 'wear', 'shirt', 'jeans', 'ethnic', 'wardrobe', 'sneaker', 'footwear', 'shoes'],
  Grooming: ['beauty', 'skincare', 'cosmetic', 'fragrance', 'grooming', 'makeup', 'haircare'],
  Home: ['home', 'furniture', 'kitchen', 'decor', 'bedding', 'mattress'],
  Fitness: ['sports', 'fitness', 'gym', 'activewear', 'running', 'outdoor'],
};

const MONTH_MAP = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function parseDateTokens(line, defaultYear = new Date().getFullYear()) {
  const dates = [];

  // Match ISO YYYY-MM-DD
  const isoMatches = line.match(/\b(20\d{2}-\d{2}-\d{2})\b/g);
  if (isoMatches) {
    for (const iso of isoMatches) {
      const d = new Date(`${iso}T00:00:00`);
      if (!Number.isNaN(d.getTime())) dates.push(d);
    }
  }

  // Match "Month Day" e.g. "Dec 5", "December 12, 2026"
  const monthFirstRegex = /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(20\d{2}))?/gi;
  let m;
  while ((m = monthFirstRegex.exec(line)) !== null) {
    const monthIndex = MONTH_MAP[m[1].toLowerCase()];
    const day = Number(m[2]);
    const year = m[3] ? Number(m[3]) : defaultYear;
    if (monthIndex !== undefined && day >= 1 && day <= 31) {
      dates.push(new Date(year, monthIndex, day));
    }
  }

  // Match "Day Month" e.g. "15 Dec", "5th January 2027"
  const dayFirstRegex = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:,?\s*(20\d{2}))?/gi;
  while ((m = dayFirstRegex.exec(line)) !== null) {
    const day = Number(m[1]);
    const monthIndex = MONTH_MAP[m[2].toLowerCase()];
    const year = m[3] ? Number(m[3]) : defaultYear;
    if (monthIndex !== undefined && day >= 1 && day <= 31) {
      dates.push(new Date(year, monthIndex, day));
    }
  }

  // Handle ranges like "Dec 12 - 18" or "Dec 12-18"
  const compactRange = line.match(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})\s*(?:-|to|–)\s*(\d{1,2})(?:,?\s*(20\d{2}))?/i
  );
  if (compactRange) {
    const monthIndex = MONTH_MAP[compactRange[1].toLowerCase()];
    const startDay = Number(compactRange[2]);
    const endDay = Number(compactRange[3]);
    const year = compactRange[4] ? Number(compactRange[4]) : defaultYear;
    if (monthIndex !== undefined && endDay >= startDay && endDay <= 31) {
      return {
        startDate: new Date(year, monthIndex, startDay),
        endDate: new Date(year, monthIndex, endDay),
      };
    }
  }

  if (dates.length === 0) return null;
  dates.sort((a, b) => a - b);
  return {
    startDate: dates[0],
    endDate: dates.length > 1 ? dates[dates.length - 1] : null,
  };
}

function inferCategories(text) {
  const lower = text.toLowerCase();
  const matched = [];
  for (const [category, words] of Object.entries(CATEGORY_KEYWORDS)) {
    if (words.some((word) => lower.includes(word))) {
      matched.push(category);
    }
  }
  return matched.length > 0 ? matched : ['General'];
}

export function extractSalesFromText(rawText = '', sourceUrl = '', referenceDate = new Date()) {
  const lines = String(rawText)
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 6);

  const refYear = new Date(referenceDate).getFullYear();
  const now = new Date(referenceDate);
  now.setHours(0, 0, 0, 0);

  const extracted = [];

  for (const line of lines) {
    const matchedBrand = KNOWN_BRANDS.find((b) => new RegExp(`\\b${b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(line));
    const hasSaleKeyword = /\b(sale|fest|festival|deal|deals|discount|off|eors|black friday|cyber monday|republic|prime|clearance|drop|savings)\b/i.test(
      line
    );
    const parsedDates = parseDateTokens(line, refYear);

    if (!matchedBrand && !hasSaleKeyword) continue;
    if (!parsedDates && !hasSaleKeyword) continue;

    // Discount extraction
    const discountMatch = line.match(/(?:up to|upto|flat|min(?:imum)?\.?)?\s*(\d{1,2})\s*(?:-|to|–)?\s*(\d{1,2})?\s*%\s*(?:off|discount)?/i);
    let expectedDiscountText = '';
    let maxDiscountPct = 0;
    if (discountMatch) {
      const n1 = Number(discountMatch[1]);
      const n2 = discountMatch[2] ? Number(discountMatch[2]) : null;
      maxDiscountPct = n2 ? Math.max(n1, n2) : n1;
      expectedDiscountText = discountMatch[0].trim();
    }

    // Build clean title
    let title = line.split(/[|–—]|:\s+(?=\d|up to|flat)/i)[0].trim();
    if (title.length > 85) {
      title = `${title.slice(0, 82).trim()}...`;
    }

    const startDate = parsedDates?.startDate || new Date(now.getTime() + 7 * 86400000);
    const endDate = parsedDates?.endDate || new Date(startDate.getTime() + 4 * 86400000);

    let status = 'predicted';
    if (endDate < now) status = 'ended';
    else if (startDate <= now && endDate >= now) status = 'live';
    else if (parsedDates) status = 'confirmed';

    const confidence = matchedBrand && parsedDates ? 'high' : parsedDates || matchedBrand ? 'medium' : 'low';

    extracted.push({
      title,
      brandOrMarketplace: matchedBrand || 'Multi-Brand',
      categoryTags: inferCategories(line),
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      expectedDiscountText: expectedDiscountText || 'Deals expected',
      maxDiscountPct,
      status,
      confidence,
      sourceUrl: sourceUrl || '',
      notes: line,
      highlights: expectedDiscountText ? [expectedDiscountText] : [],
      extractedFromBlog: true,
    });
  }

  return extracted;
}
