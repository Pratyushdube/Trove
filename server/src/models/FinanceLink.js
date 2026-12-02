import mongoose from 'mongoose';

const financeLinkSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Brokerage', 'Banking', 'Tax & Compliance', 'Calculator', 'Credit Cards', 'Learning', 'Tracking', 'Other'],
      default: 'Other',
    },
    description: { type: String, default: '', trim: true },
    tags: { type: [String], default: [] },
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const FinanceLink = mongoose.model('FinanceLink', financeLinkSchema);
