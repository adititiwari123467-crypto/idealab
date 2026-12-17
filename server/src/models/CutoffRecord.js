import mongoose from 'mongoose';

const cutoffRecordSchema = new mongoose.Schema(
  {
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true
    },
    examName: {
      type: String,
      enum: ['JEE Main', 'JEE Advanced', 'CUET'],
      required: true,
      index: true
    },
    year: {
      type: Number,
      required: true,
      index: true
    },
    round: {
      type: String,
      default: 'Final Round'
    },
    branch: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    category: {
      type: String,
      enum: ['OPEN', 'OBC-NCL', 'EWS', 'SC', 'ST', 'PWD'],
      required: true,
      index: true
    },
    quota: {
      type: String,
      enum: ['AI', 'HS', 'OS'],
      default: 'AI'
    },
    openingRank: {
      type: Number,
      min: 1
    },
    closingRank: {
      type: Number,
      min: 1
    },
    closingPercentile: {
      type: Number,
      min: 0,
      max: 100
    },
    closingCuetScore: {
      type: Number,
      min: 0
    },
    sourceReference: {
      type: String,
      required: true,
      trim: true
    },
    isVerifiedReference: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: 'CutoffRecords'
  }
);

cutoffRecordSchema.index({ examName: 1, category: 1, year: -1, branch: 1 });

export const CutoffRecord = mongoose.model('CutoffRecord', cutoffRecordSchema);
