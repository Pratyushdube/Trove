import mongoose from 'mongoose';

const financeRuleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Budgeting', 'Emergency', 'Investing', 'Tax', 'Credit & Debt', 'Insurance', 'Retirement', 'Other'],
      default: 'Budgeting',
    },
    formulaOrRule: { type: String, required: true, trim: true },
    summary: { type: String, default: '', trim: true },
    example: { type: String, default: '', trim: true },
    tags: { type: [String], default: [] },
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const FinanceRule = mongoose.model('FinanceRule', financeRuleSchema);
