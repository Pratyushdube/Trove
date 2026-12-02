import mongoose from 'mongoose';

const saleEventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    brandOrMarketplace: { type: String, required: true, trim: true },
    categoryTags: { type: [String], default: [] },
    startDate: { type: Date, required: true },
    endDate: { type: Date, default: null },
    expectedDiscountText: { type: String, default: '', trim: true },
    maxDiscountPct: { type: Number, default: 0, min: 0, max: 95 },
    status: {
      type: String,
      enum: ['predicted', 'confirmed', 'live', 'ended'],
      default: 'predicted',
    },
    confidence: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    sourceUrl: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    highlights: { type: [String], default: [] },
    extractedFromBlog: { type: Boolean, default: false },
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const SaleEvent = mongoose.model('SaleEvent', saleEventSchema);
