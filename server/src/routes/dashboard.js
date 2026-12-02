import express from 'express';
import { dataStore, getStorageMode } from '../services/dataStore.js';
import { computeBudgetInsights, matchItemToSales } from '../utils/budgetEngine.js';
import { buildDriveLinks } from '../utils/driveHelper.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const [
      budgetConfigs,
      wishlistItems,
      saleEvents,
      calendarEvents,
      financeRules,
      financeLinks,
      financeLedger,
      careerDocuments,
      vaultItems,
    ] = await Promise.all([
      dataStore.list('budgetConfig'),
      dataStore.list('wishlistItems'),
      dataStore.list('saleEvents', {}, { startDate: 1 }),
      dataStore.list('calendarEvents', {}, { startAt: 1 }),
      dataStore.list('financeRules'),
      dataStore.list('financeLinks'),
      dataStore.list('financeLedger', {}, { date: -1 }),
      dataStore.list('careerDocuments'),
      dataStore.list('vaultItems'),
    ]);

    const activeConfig = budgetConfigs[0] || {};
    const now = new Date();
    const budgetSummary = computeBudgetInsights(activeConfig, wishlistItems, saleEvents, now);

    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const upcomingEvents = calendarEvents
      .filter((ev) => !ev.completed && new Date(ev.startAt) >= startOfToday)
      .slice(0, 6);

    const overdueTasks = calendarEvents
      .filter((ev) => !ev.completed && new Date(ev.startAt) < startOfToday)
      .slice(0, 5);

    const enrichedSales = saleEvents
      .filter((sale) => {
        const end = sale.endDate ? new Date(sale.endDate) : new Date(sale.startDate);
        return sale.status !== 'ended' && end >= startOfToday;
      })
      .map((sale) => {
        const matchedItems = wishlistItems.filter(
          (w) => w.status !== 'purchased' && w.status !== 'skipped' && matchItemToSales(w, [sale], now).length > 0
        );
        return {
          ...sale,
          matchedWishlistCount: matchedItems.length,
          matchedWishlistNames: matchedItems.map((m) => m.name),
        };
      })
      .slice(0, 5);

    const primaryResumeRaw =
      careerDocuments.find((d) => d.isPrimaryResume) ||
      careerDocuments.find((d) => d.docType === 'resume') ||
      null;

    const primaryResume = primaryResumeRaw
      ? { ...primaryResumeRaw, driveLinks: buildDriveLinks(primaryResumeRaw.driveUrl) }
      : null;

    const totalInvestments = financeLedger
      .filter((e) => e.entryType === 'investment')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const totalExpenses = financeLedger
      .filter((e) => e.entryType === 'expense')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    res.json({
      storageMode: getStorageMode(),
      todayDate: now.toISOString(),
      budgetSummary,
      upcomingEvents,
      overdueTasks,
      liveAndUpcomingSales: enrichedSales,
      pinnedRules: financeRules.filter((r) => r.pinned).slice(0, 4),
      pinnedLinks: financeLinks.filter((l) => l.pinned).slice(0, 4),
      primaryResume,
      pinnedCareerDocs: careerDocuments.filter((d) => d.pinned && !d.isPrimaryResume).slice(0, 4),
      pinnedVaultItems: vaultItems.filter((v) => v.pinned).slice(0, 4),
      counts: {
        rules: financeRules.length,
        links: financeLinks.length,
        wishlistActive: wishlistItems.filter((w) => w.status === 'wishlist' || w.status === 'planned').length,
        careerDocs: careerDocuments.length,
        pendingEvents: calendarEvents.filter((e) => !e.completed).length,
        upcomingSales: enrichedSales.length,
        vaultItems: vaultItems.length,
      },
      ledgerSummary: {
        totalInvestments,
        totalExpenses,
        entryCount: financeLedger.length,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
