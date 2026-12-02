export function getMonthKey(date = new Date()) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function normalizeBudgetConfig(raw = {}) {
  return {
    currency: raw.currency || '₹',
    mode: raw.mode === 'fixed_cap' ? 'fixed_cap' : 'income_percentage',
    monthlyIncome: Number(raw.monthlyIncome ?? 100000),
    fixedWishlistCap: Number(raw.fixedWishlistCap ?? 12000),
    needsPct: Number(raw.needsPct ?? 50),
    investmentsPct: Number(raw.investmentsPct ?? 30),
    lifestylePct: Number(raw.lifestylePct ?? 20),
    wishlistShareOfLifestylePct: Number(raw.wishlistShareOfLifestylePct ?? 60),
    minUtilizationPct: Number(raw.minUtilizationPct ?? 65),
    softWarningPct: Number(raw.softWarningPct ?? 85),
    hardCapPct: Number(raw.hardCapPct ?? 100),
    allowRollover: raw.allowRollover !== undefined ? Boolean(raw.allowRollover) : true,
    maxRolloverPct: Number(raw.maxRolloverPct ?? 25),
    previousMonthUnused: Number(raw.previousMonthUnused ?? 0),
    bigTicketThreshold: Number(raw.bigTicketThreshold ?? 5000),
    targetSaleDiscountPct: Number(raw.targetSaleDiscountPct ?? 15),
    payDayOfMonth: Number(raw.payDayOfMonth ?? 1),
  };
}

export function matchItemToSales(item, saleEvents = [], referenceDate = new Date()) {
  const brand = (item.brand || '').toLowerCase().trim();
  const marketplace = (item.marketplace || '').toLowerCase().trim();
  const category = (item.category || '').toLowerCase().trim();
  const itemName = (item.name || '').toLowerCase();

  const now = new Date(referenceDate);
  now.setHours(0, 0, 0, 0);

  return saleEvents.filter((sale) => {
    const end = sale.endDate ? new Date(sale.endDate) : new Date(sale.startDate);
    if (sale.status === 'ended' || end < now) return false;

    const saleBrand = (sale.brandOrMarketplace || '').toLowerCase();
    const saleTitle = (sale.title || '').toLowerCase();
    const saleTags = (sale.categoryTags || []).map((t) => t.toLowerCase());

    if (brand && (saleBrand.includes(brand) || saleTitle.includes(brand))) return true;
    if (marketplace && (saleBrand.includes(marketplace) || saleTitle.includes(marketplace))) return true;
    if (brand && itemName.includes(brand) && saleBrand.includes(brand)) return true;
    if (category && category !== 'other' && saleTags.some((tag) => tag.includes(category) || category.includes(tag))) {
      return true;
    }
    return false;
  });
}

export function computeBudgetInsights(rawConfig, wishlistItems = [], saleEvents = [], referenceDate = new Date()) {
  const config = normalizeBudgetConfig(rawConfig);
  const now = new Date(referenceDate);
  const monthKey = getMonthKey(now);

  const lifestylePool =
    config.mode === 'income_percentage'
      ? Math.round((config.monthlyIncome * config.lifestylePct) / 100)
      : config.fixedWishlistCap;

  const baseAllowance =
    config.mode === 'income_percentage'
      ? Math.round((lifestylePool * config.wishlistShareOfLifestylePct) / 100)
      : Math.round(config.fixedWishlistCap);

  const maxRolloverBonus = Math.round((baseAllowance * config.maxRolloverPct) / 100);
  const rolloverBonus = config.allowRollover
    ? Math.min(Math.max(0, config.previousMonthUnused), maxRolloverBonus)
    : 0;

  const effectiveAllowance = Math.max(0, baseAllowance + rolloverBonus);

  const needsAllocation =
    config.mode === 'income_percentage' ? Math.round((config.monthlyIncome * config.needsPct) / 100) : 0;
  const investmentsAllocation =
    config.mode === 'income_percentage' ? Math.round((config.monthlyIncome * config.investmentsPct) / 100) : 0;

  const purchasedThisMonth = [];
  const plannedThisMonth = [];
  const backlogWishlist = [];

  for (const item of wishlistItems) {
    if (item.status === 'purchased') {
      const pMonth = item.purchasedAt ? getMonthKey(item.purchasedAt) : item.plannedMonth;
      if (pMonth === monthKey) {
        purchasedThisMonth.push(item);
      }
    } else if (item.status === 'planned') {
      if (!item.plannedMonth || item.plannedMonth === monthKey) {
        plannedThisMonth.push(item);
      }
    } else if (item.status === 'wishlist') {
      backlogWishlist.push(item);
    }
  }

  const spentThisMonth = purchasedThisMonth.reduce(
    (sum, item) => sum + Number(item.purchasedAmount ?? item.price ?? 0),
    0
  );
  const plannedCostThisMonth = plannedThisMonth.reduce((sum, item) => sum + Number(item.price || 0), 0);
  const plannedSaleProjectedCost = plannedThisMonth.reduce(
    (sum, item) => sum + Number(item.targetSalePrice ?? item.price ?? 0),
    0
  );

  const committedTotal = spentThisMonth + plannedCostThisMonth;
  const remainingSpendable = effectiveAllowance - spentThisMonth;
  const remainingAfterPlanned = effectiveAllowance - committedTotal;

  const spentPct = effectiveAllowance > 0 ? Math.round((spentThisMonth / effectiveAllowance) * 1000) / 10 : 0;
  const committedPct = effectiveAllowance > 0 ? Math.round((committedTotal / effectiveAllowance) * 1000) / 10 : 0;

  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const monthElapsedPct = Math.round((dayOfMonth / daysInMonth) * 1000) / 10;

  const minTargetAmount = Math.round((effectiveAllowance * config.minUtilizationPct) / 100);
  const softWarningAmount = Math.round((effectiveAllowance * config.softWarningPct) / 100);
  const hardCapAmount = Math.round((effectiveAllowance * config.hardCapPct) / 100);

  let status = 'early_track';
  let statusLabel = 'Healthy Room Left';
  let statusTone = 'info';

  if (committedTotal > hardCapAmount) {
    status = 'over_budget';
    statusLabel = 'Over Budget';
    statusTone = 'danger';
  } else if (committedTotal > effectiveAllowance) {
    status = 'above_base';
    statusLabel = 'Above Base (Within Buffer)';
    statusTone = 'warning';
  } else if (committedPct >= config.softWarningPct) {
    status = 'near_cap';
    statusLabel = 'Near Monthly Cap';
    statusTone = 'warning';
  } else if (committedPct >= config.minUtilizationPct) {
    status = 'sweet_spot';
    statusLabel = 'In the Sweet Spot';
    statusTone = 'success';
  } else if (dayOfMonth >= 18 || monthElapsedPct - committedPct >= 25) {
    status = 'underspending';
    statusLabel = 'Underspending Pace';
    statusTone = 'underspend';
  }

  const insights = [];
  const cur = config.currency;

  if (committedTotal > effectiveAllowance) {
    const overBy = committedTotal - effectiveAllowance;
    const deferCandidate = [...plannedThisMonth]
      .sort((a, b) => {
        const rank = { someday: 0, want: 1, must_have: 2 };
        return (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1) || b.price - a.price;
      })[0];
    insights.push({
      type: 'warning',
      title: `Over base monthly allowance by ${cur}${overBy.toLocaleString('en-IN')}`,
      detail: deferCandidate
        ? `Deferring "${deferCandidate.name}" (${cur}${Number(deferCandidate.price).toLocaleString('en-IN')}) moves you back inside your target cap.`
        : 'Trim or defer a planned purchase to next month to stay balanced.',
    });
  } else if (status === 'underspending' || committedTotal < minTargetAmount) {
    const gapToSweetSpot = Math.max(0, minTargetAmount - committedTotal);
    const priorityRank = { must_have: 0, want: 1, someday: 2 };
    const fittingCandidate = [...backlogWishlist]
      .filter((item) => Number(item.price) <= Math.max(0, remainingAfterPlanned))
      .sort((a, b) => (priorityRank[a.priority] ?? 1) - (priorityRank[b.priority] ?? 1) || b.price - a.price)[0];

    if (gapToSweetSpot > 0) {
      insights.push({
        type: 'opportunity',
        title: `${cur}${gapToSweetSpot.toLocaleString('en-IN')} below your ${config.minUtilizationPct}% sweet-spot floor`,
        detail: fittingCandidate
          ? `You have ${cur}${remainingAfterPlanned.toLocaleString('en-IN')} free without overspending — "${fittingCandidate.name}" (${cur}${Number(fittingCandidate.price).toLocaleString('en-IN')}) fits cleanly this month.`
          : config.allowRollover
            ? `Unused funds up to ${cur}${maxRolloverBonus.toLocaleString('en-IN')} can roll over into next month's allowance.`
            : 'Consider promoting a priority item or sweeping unused budget into investments.',
      });
    }
  } else {
    insights.push({
      type: 'success',
      title: `Balanced pacing at ${committedPct}% of your ${cur}${effectiveAllowance.toLocaleString('en-IN')} allowance`,
      detail: `You are inside your ${config.minUtilizationPct}%–${config.hardCapPct}% healthy zone with ${cur}${Math.max(0, remainingAfterPlanned).toLocaleString('en-IN')} unallocated buffer.`,
    });
  }

  // Big ticket & sale insights
  const bigTicketPlanned = plannedThisMonth.filter((item) => Number(item.price) >= config.bigTicketThreshold);
  if (bigTicketPlanned.length > 0) {
    const names = bigTicketPlanned.slice(0, 2).map((i) => i.name).join(', ');
    insights.push({
      type: 'tip',
      title: `${bigTicketPlanned.length} big-ticket item(s) planned (≥ ${cur}${config.bigTicketThreshold.toLocaleString('en-IN')})`,
      detail: `${names}: check target sale prices or wait for a ≥${config.targetSaleDiscountPct}% drop before pulling the trigger.`,
    });
  }

  const saleMatches = [];
  for (const item of [...plannedThisMonth, ...backlogWishlist]) {
    const matches = matchItemToSales(item, saleEvents, now);
    if (matches.length > 0) {
      saleMatches.push({
        itemId: item._id || item.id,
        itemName: item.name,
        price: item.price,
        saleTitle: matches[0].title,
        saleBrand: matches[0].brandOrMarketplace,
        expectedDiscountText: matches[0].expectedDiscountText,
        startDate: matches[0].startDate,
      });
    }
  }

  if (saleMatches.length > 0) {
    const topMatch = saleMatches[0];
    insights.push({
      type: 'sale',
      title: `${saleMatches.length} wishlist item(s) align with tracked sales`,
      detail: `"${topMatch.itemName}" matches ${topMatch.saleBrand} (${topMatch.saleTitle}${topMatch.expectedDiscountText ? ` · ${topMatch.expectedDiscountText}` : ''}).`,
    });
  }

  // Category breakdown across purchased + planned this month
  const categoryTotalsMap = new Map();
  for (const item of [...purchasedThisMonth, ...plannedThisMonth]) {
    const cat = item.category || 'Other';
    const val = item.status === 'purchased' ? Number(item.purchasedAmount ?? item.price ?? 0) : Number(item.price || 0);
    categoryTotalsMap.set(cat, (categoryTotalsMap.get(cat) || 0) + val);
  }
  const categoryBreakdown = Array.from(categoryTotalsMap.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      sharePct: committedTotal > 0 ? Math.round((amount / committedTotal) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    monthKey,
    config,
    allocations: {
      lifestylePool,
      baseAllowance,
      rolloverBonus,
      effectiveAllowance,
      needsAllocation,
      investmentsAllocation,
      minTargetAmount,
      softWarningAmount,
      hardCapAmount,
    },
    totals: {
      spentThisMonth,
      plannedCostThisMonth,
      plannedSaleProjectedCost,
      potentialSaleSavings: Math.max(0, plannedCostThisMonth - plannedSaleProjectedCost),
      committedTotal,
      remainingSpendable,
      remainingAfterPlanned,
      spentPct,
      committedPct,
      monthElapsedPct,
      dayOfMonth,
      daysInMonth,
      purchasedCount: purchasedThisMonth.length,
      plannedCount: plannedThisMonth.length,
      backlogCount: backlogWishlist.length,
    },
    status,
    statusLabel,
    statusTone,
    insights,
    categoryBreakdown,
    saleMatches,
  };
}
