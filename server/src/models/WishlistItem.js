import mongoose from 'mongoose';

const wishlistItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, default: '', trim: true },
    marketplace: { type: String, default: '', trim: true },
    price: { type: Number, required: true, min: 0 },
    targetSalePrice: { type: Number, default: null, min: 0 },
    category: {
      type: String,
      enum: ['Tech', 'Apparel', 'Home', 'Fitness', 'Grooming', 'Books & Gear', 'Travel', 'Other'],
      default: 'Other',
    },
    priority: {
      type: String,
      enum: ['must_have', 'want', 'someday'],
      default: 'want',
    },
    status: {
      type: String,
      enum: ['wishlist', 'planned', 'purchased', 'skipped'],
      default: 'wishlist',
    },
    plannedMonth: { type: String, default: '' }, // YYYY-MM
    purchasedAt: { type: Date, default: null },
    purchasedAmount: { type: Number, default: null, min: 0 },
    url: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const WishlistItem = mongoose.model('WishlistItem', wishlistItemSchema);
