import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { FinanceRule } from '../models/FinanceRule.js';
import { FinanceLink } from '../models/FinanceLink.js';
import { FinanceLedger } from '../models/FinanceLedger.js';
import { BudgetConfig } from '../models/BudgetConfig.js';
import { WishlistItem } from '../models/WishlistItem.js';
import { CareerDocument } from '../models/CareerDocument.js';
import { CalendarEvent } from '../models/CalendarEvent.js';
import { SaleEvent } from '../models/SaleEvent.js';
import { VaultItem } from '../models/VaultItem.js';
import { SyncSettings } from '../models/SyncSettings.js';
import { buildInitialSeedData } from '../utils/seedData.js';

const MODELS = {
  financeRules: FinanceRule,
  financeLinks: FinanceLink,
  financeLedger: FinanceLedger,
  budgetConfig: BudgetConfig,
  wishlistItems: WishlistItem,
  careerDocuments: CareerDocument,
  calendarEvents: CalendarEvent,
  saleEvents: SaleEvent,
  vaultItems: VaultItem,
  syncSettings: SyncSettings,
};

let storageMode = 'uninitialized'; // 'mongodb' | 'local_json'
let dbFilePath = path.resolve(__dirname, '../../data/trove-db.json');
let memoryState = null;

function generateId() {
  return crypto.randomBytes(12).toString('hex');
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function withIdsAndTimestamps(item) {
  const now = new Date().toISOString();
  return {
    _id: item._id || generateId(),
    createdAt: item.createdAt || now,
    updatedAt: item.updatedAt || now,
    ...item,
  };
}

async function ensureLocalDataLoaded() {
  if (memoryState) return memoryState;
  await fs.mkdir(path.dirname(dbFilePath), { recursive: true });
  try {
    const raw = await fs.readFile(dbFilePath, 'utf-8');
    memoryState = JSON.parse(raw);
  } catch {
    const seeded = buildInitialSeedData();
    memoryState = {};
    for (const [key, items] of Object.entries(seeded)) {
      memoryState[key] = items.map((item) => withIdsAndTimestamps(item));
    }
    await persistLocalData();
  }
  return memoryState;
}

async function persistLocalData() {
  if (!memoryState) return;
  await fs.mkdir(path.dirname(dbFilePath), { recursive: true });
  await fs.writeFile(dbFilePath, JSON.stringify(memoryState, null, 2), 'utf-8');
}

async function seedMongoIfEmpty() {
  const ruleCount = await FinanceRule.countDocuments();
  const budgetCount = await BudgetConfig.countDocuments();
  const vaultCount = await VaultItem.countDocuments();
  if (ruleCount === 0 && budgetCount === 0 && vaultCount === 0) {
    const seed = buildInitialSeedData();
    await Promise.all(
      Object.entries(seed).map(([key, docs]) => (docs.length ? MODELS[key].insertMany(docs) : Promise.resolve()))
    );
  }
}

export async function initDatabase({
  mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/trove',
  allowLocalFallback = process.env.ALLOW_LOCAL_FALLBACK !== 'false',
  localFilePath,
} = {}) {
  if (localFilePath) {
    dbFilePath = localFilePath;
    memoryState = null;
  }

  if (process.env.USE_LOCAL_STORE === 'true') {
    storageMode = 'local_json';
    await ensureLocalDataLoaded();
    return { mode: storageMode };
  }

  try {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2500 });
    }
    storageMode = 'mongodb';
    await seedMongoIfEmpty();
    return { mode: storageMode };
  } catch (err) {
    if (!allowLocalFallback) {
      throw err;
    }
    storageMode = 'local_json';
    await ensureLocalDataLoaded();
    return { mode: storageMode, warning: err.message };
  }
}

export function getStorageMode() {
  return storageMode;
}

export function resetLocalCacheForTest(customPath) {
  if (customPath) dbFilePath = customPath;
  memoryState = null;
  storageMode = 'local_json';
}

function matchesQuery(doc, filter = {}) {
  for (const [k, v] of Object.entries(filter)) {
    if (v === undefined) continue;
    if (doc[k] !== v) return false;
  }
  return true;
}

export const dataStore = {
  async list(collection, filter = {}, sort = { createdAt: -1 }) {
    if (storageMode === 'mongodb') {
      return MODELS[collection].find(filter).sort(sort).lean();
    }
    const state = await ensureLocalDataLoaded();
    const list = (state[collection] || []).filter((doc) => matchesQuery(doc, filter)).map(clone);
    const entries = Object.entries(sort || {});
    if (entries.length > 0) {
      list.sort((a, b) => {
        for (const [field, dir] of entries) {
          const av = a[field];
          const bv = b[field];
          if (av === bv) continue;
          if (av === undefined || av === null) return 1;
          if (bv === undefined || bv === null) return -1;
          const cmp = String(av).localeCompare(String(bv));
          if (cmp !== 0) return dir < 0 ? -cmp : cmp;
        }
        return 0;
      });
    }
    return list;
  },

  async findById(collection, id) {
    if (storageMode === 'mongodb') {
      return MODELS[collection].findById(id).lean();
    }
    const state = await ensureLocalDataLoaded();
    const found = (state[collection] || []).find((doc) => String(doc._id) === String(id));
    return found ? clone(found) : null;
  },

  async findOne(collection, filter = {}) {
    if (storageMode === 'mongodb') {
      return MODELS[collection].findOne(filter).lean();
    }
    const state = await ensureLocalDataLoaded();
    const found = (state[collection] || []).find((doc) => matchesQuery(doc, filter));
    return found ? clone(found) : null;
  },

  async create(collection, payload) {
    if (storageMode === 'mongodb') {
      const created = await MODELS[collection].create(payload);
      return created.toObject();
    }
    const state = await ensureLocalDataLoaded();
    state[collection] = state[collection] || [];
    const doc = withIdsAndTimestamps(payload);
    state[collection].unshift(doc);
    await persistLocalData();
    return clone(doc);
  },

  async insertMany(collection, items) {
    if (!items || items.length === 0) return [];
    if (storageMode === 'mongodb') {
      const docs = await MODELS[collection].insertMany(items);
      return docs.map((d) => d.toObject());
    }
    const state = await ensureLocalDataLoaded();
    state[collection] = state[collection] || [];
    const created = items.map((item) => withIdsAndTimestamps(item));
    state[collection].unshift(...created);
    await persistLocalData();
    return clone(created);
  },

  async updateById(collection, id, updates) {
    if (storageMode === 'mongodb') {
      return MODELS[collection].findByIdAndUpdate(id, updates, { new: true, runValidators: true }).lean();
    }
    const state = await ensureLocalDataLoaded();
    const list = state[collection] || [];
    const idx = list.findIndex((doc) => String(doc._id) === String(id));
    if (idx === -1) return null;
    list[idx] = {
      ...list[idx],
      ...updates,
      _id: list[idx]._id,
      updatedAt: new Date().toISOString(),
    };
    await persistLocalData();
    return clone(list[idx]);
  },

  async upsertOne(collection, filter, updates) {
    if (storageMode === 'mongodb') {
      return MODELS[collection]
        .findOneAndUpdate(filter, { $set: updates }, { new: true, upsert: true, runValidators: true })
        .lean();
    }
    const state = await ensureLocalDataLoaded();
    state[collection] = state[collection] || [];
    const idx = state[collection].findIndex((doc) => matchesQuery(doc, filter));
    if (idx === -1) {
      const created = withIdsAndTimestamps({ ...filter, ...updates });
      state[collection].push(created);
      await persistLocalData();
      return clone(created);
    }
    state[collection][idx] = {
      ...state[collection][idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    await persistLocalData();
    return clone(state[collection][idx]);
  },

  async deleteById(collection, id) {
    if (storageMode === 'mongodb') {
      return MODELS[collection].findByIdAndDelete(id).lean();
    }
    const state = await ensureLocalDataLoaded();
    const list = state[collection] || [];
    const idx = list.findIndex((doc) => String(doc._id) === String(id));
    if (idx === -1) return null;
    const [removed] = list.splice(idx, 1);
    await persistLocalData();
    return clone(removed);
  },

  async deleteMany(collection, filter = {}) {
    if (storageMode === 'mongodb') {
      return MODELS[collection].deleteMany(filter);
    }
    const state = await ensureLocalDataLoaded();
    const before = (state[collection] || []).length;
    state[collection] = (state[collection] || []).filter((doc) => !matchesQuery(doc, filter));
    await persistLocalData();
    return { deletedCount: before - state[collection].length };
  },
};
