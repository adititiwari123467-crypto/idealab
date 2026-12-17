import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    originalFileName: {
      type: String,
      required: true,
      trim: true
    },
    storedFileName: {
      type: String,
      required: true
    },
    mimeType: {
      type: String,
      required: true
    },
    fileSizeBytes: {
      type: Number,
      required: true
    },
    extractedTextRedacted: {
      type: String,
      required: true
    },
    parsedSections: {
      skills: { type: [String], default: [] },
      educationLines: { type: [String], default: [] },
      experienceLines: { type: [String], default: [] },
      projectLines: { type: [String], default: [] },
      wordCount: { type: Number, default: 0 }
    },
    piiRedactedCount: {
      type: Number,
      default: 0
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: 'Resumes'
  }
);

export const Resume = mongoose.model('Resume', resumeSchema);
