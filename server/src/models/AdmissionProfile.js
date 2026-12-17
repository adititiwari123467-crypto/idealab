import mongoose from 'mongoose';

const admissionProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    examName: {
      type: String,
      enum: ['JEE Main', 'JEE Advanced', 'CUET'],
      required: true
    },
    rank: {
      type: Number,
      min: 1
    },
    percentile: {
      type: Number,
      min: 0,
      max: 100
    },
    score: {
      type: Number,
      min: 0
    },
    category: {
      type: String,
      enum: ['OPEN', 'OBC-NCL', 'EWS', 'SC', 'ST', 'PWD'],
      default: 'OPEN'
    },
    domicileState: {
      type: String,
      required: true,
      trim: true
    },
    preferredBranches: {
      type: [String],
      default: []
    },
    maxAnnualBudgetInr: {
      type: Number,
      min: 0,
      default: 500000
    },
    preferredLocations: {
      type: [String],
      default: []
    },
    aiGuidanceSummary: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'AdmissionProfiles'
  }
);

export const AdmissionProfile = mongoose.model('AdmissionProfile', admissionProfileSchema);
