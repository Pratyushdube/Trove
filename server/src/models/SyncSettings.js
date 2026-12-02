import mongoose from 'mongoose';

const syncSettingsSchema = new mongoose.Schema(
  {
    settingsKey: { type: String, default: 'primary', unique: true },
    googleCalendarIcsUrl: { type: String, default: '', trim: true },
    googleCalendarConnected: { type: Boolean, default: false },
    lastSyncedAt: { type: Date, default: null },
    lastSyncCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const SyncSettings = mongoose.model('SyncSettings', syncSettingsSchema);
