import mongoose from 'mongoose';

const financeLedgerSchema = new mongoose.Schema(
  {
    entryType: {
      type: String,
      enum: ['expense', 'income', 'investment'],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, default: 'General', trim: true },
    accountOrAsset: { type: String, default: '', trim: true },
    date: { type: Date, default: Date.now },
    recurring: { type: Boolean, default: false },
    notes: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

export const FinanceLedger = mongoose.model('FinanceLedger', financeLedgerSchema);
