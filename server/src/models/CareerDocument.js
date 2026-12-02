import mongoose from 'mongoose';

const careerDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    docType: {
      type: String,
      enum: ['resume', 'identity', 'tax', 'education', 'offer', 'certification', 'other'],
      default: 'other',
    },
    categoryLabel: { type: String, default: '', trim: true },
    docNumberMasked: { type: String, default: '', trim: true },
    docNumberFull: { type: String, default: '', trim: true },
    driveUrl: { type: String, default: '', trim: true },
    fileUrl: { type: String, default: '', trim: true },
    fileName: { type: String, default: '', trim: true },
    fileSize: { type: Number, default: 0 },
    mimeType: { type: String, default: '', trim: true },
    version: { type: String, default: 'v1.0', trim: true },
    isPrimaryResume: { type: Boolean, default: false },
    tags: { type: [String], default: [] },
    notes: { type: String, default: '', trim: true },
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const CareerDocument = mongoose.model('CareerDocument', careerDocumentSchema);
