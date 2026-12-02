import mongoose from 'mongoose';

const checklistItemSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    done: { type: Boolean, default: false },
  },
  { _id: true }
);

const calendarEventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    eventType: {
      type: String,
      enum: ['task', 'reminder', 'event', 'countdown'],
      default: 'task',
    },
    startAt: { type: Date, required: true },
    endAt: { type: Date, default: null },
    allDay: { type: Boolean, default: false },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    completed: { type: Boolean, default: false },
    showCountdown: { type: Boolean, default: true },
    checklist: { type: [checklistItemSchema], default: [] },
    source: {
      type: String,
      enum: ['local', 'google_ics', 'google_oauth'],
      default: 'local',
    },
    externalId: { type: String, default: '', trim: true },
    category: { type: String, default: 'Personal', trim: true },
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const CalendarEvent = mongoose.model('CalendarEvent', calendarEventSchema);
