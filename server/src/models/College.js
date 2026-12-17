import mongoose from 'mongoose';

const collegeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true
    },
    shortName: {
      type: String,
      trim: true,
      index: true
    },
    institutionType: {
      type: String,
      enum: ['IIT', 'NIT', 'IIIT', 'Central University', 'State University', 'Private University', 'GFTI'],
      required: true,
      index: true
    },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true, index: true },
    acceptedExams: {
      type: [String],
      enum: ['JEE Main', 'JEE Advanced', 'CUET'],
      required: true,
      index: true
    },
    branchesOffered: {
      type: [String],
      required: true
    },
    annualFeeInr: {
      type: Number,
      required: true,
      min: 0
    },
    medianPackageLpa: {
      type: Number,
      min: 0,
      default: 0
    },
    highestPackageLpa: {
      type: Number,
      min: 0,
      default: 0
    },
    placementRatePercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    nirfRank: {
      type: Number,
      min: 1
    },
    eligibilitySummary: {
      type: String,
      trim: true,
      default: ''
    },
    officialWebsite: {
      type: String,
      trim: true,
      default: ''
    },
    dataSourceLabel: {
      type: String,
      required: true,
      trim: true
    },
    verifiedYear: {
      type: Number,
      required: true
    }
  },
  {
    timestamps: true,
    collection: 'Colleges'
  }
);

collegeSchema.index({ state: 1, institutionType: 1 });

export const College = mongoose.model('College', collegeSchema);
