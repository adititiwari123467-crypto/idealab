import mongoose from 'mongoose';

const resumeAnalysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
      index: true
    },
    targetRole: {
      type: String,
      trim: true,
      default: 'Software Developer'
    },
    jobDescriptionExcerpt: {
      type: String,
      trim: true,
      default: ''
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true
    },
    atsCompatibilityScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true
    },
    scoreBreakdown: {
      skillsMatch: { type: Number, default: 0 },
      experienceImpact: { type: Number, default: 0 },
      atsFormatting: { type: Number, default: 0 },
      projectQuality: { type: Number, default: 0 },
      educationClarity: { type: Number, default: 0 }
    },
    technicalSkillsDetected: { type: [String], default: [] },
    softSkillsDetected: { type: [String], default: [] },
    missingKeywords: { type: [String], default: [] },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    improvedBulletSuggestions: [
      {
        originalContext: String,
        improvedSuggestion: String,
        rationale: String
      }
    ],
    jdMatchSummary: { type: String, default: '' },
    aiModelUsed: { type: String, default: '' },
    analysisStatus: {
      type: String,
      enum: ['ai_enriched', 'baseline_only'],
      default: 'ai_enriched'
    }
  },
  {
    timestamps: true,
    collection: 'ResumeAnalyses'
  }
);

resumeAnalysisSchema.index({ userId: 1, createdAt: -1 });

export const ResumeAnalysis = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
