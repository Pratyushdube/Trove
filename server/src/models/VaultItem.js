import mongoose from 'mongoose';

const vaultChecklistSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    done: { type: Boolean, default: false },
  },
  { _id: true }
);

const vaultItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, default: '', trim: true },
    kind: {
      type: String,
      enum: ['note', 'link', 'checklist', 'snippet', 'reference'],
      default: 'note',
    },
    category: { type: String, default: 'General', trim: true },
    tags: { type: [String], default: [] },
    url: { type: String, default: '', trim: true },
    checklist: { type: [vaultChecklistSchema], default: [] },
    pinned: { type: Boolean, default: false },
    colorAccent: { type: String, default: 'amber', trim: true },
  },
  { timestamps: true }
);

export const VaultItem = mongoose.model('VaultItem', vaultItemSchema);
