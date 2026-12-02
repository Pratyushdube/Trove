import mongoose from 'mongoose';

const budgetConfigSchema = new mongoose.Schema(
  {
    configKey: { type: String, default: 'primary', unique: true },
    currency: { type: String, default: '₹' },
    mode: {
      type: String,
      enum: ['income_percentage', 'fixed_cap'],
      default: 'income_percentage',
    },
    monthlyIncome: { type: Number, default: 100000, min: 0 },
    fixedWishlistCap: { type: Number, default: 12000, min: 0 },
    needsPct: { type: Number, default: 50, min: 0, max: 100 },
    investmentsPct: { type: Number, default: 30, min: 0, max: 100 },
    lifestylePct: { type: Number, default: 20, min: 0, max: 100 },
    wishlistShareOfLifestylePct: { type: Number, default: 60, min: 0, max: 100 },
    minUtilizationPct: { type: Number, default: 65, min: 0, max: 100 },
    softWarningPct: { type: Number, default: 85, min: 0, max: 150 },
    hardCapPct: { type: Number, default: 100, min: 50, max: 200 },
    allowRollover: { type: Boolean, default: true },
    maxRolloverPct: { type: Number, default: 25, min: 0, max: 100 },
    previousMonthUnused: { type: Number, default: 0, min: 0 },
    bigTicketThreshold: { type: Number, default: 5000, min: 0 },
    targetSaleDiscountPct: { type: Number, default: 15, min: 0, max: 90 },
    payDayOfMonth: { type: Number, default: 1, min: 1, max: 28 },
  },
  { timestamps: true }
);

export const BudgetConfig = mongoose.model('BudgetConfig', budgetConfigSchema);
