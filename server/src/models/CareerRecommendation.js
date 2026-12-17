import mongoose from 'mongoose';

const recommendationItemSchema = new mongoose.Schema(
  {
    careerTitle: { type: String, required: true },
    matchPercentage: { type: Number, min: 0, max: 100, required: true },
    summaryReason: { type: String, required: true },
    requiredSkills: { type: [String], default: [] },
    recommendedTechnologies: { type: [String], default: [] },
    suggestedProjects: { type: [String], default: [] },
    recommendedCertifications: { type: [String], default: [] },
    careerOpportunities: { type: [String], default: [] },
    skillGaps: { type: [String], default: [] }
  },
  { _id: false }
);

const careerRecommendationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    inputSnapshot: {
      interests: [String],
      technicalSkills: [String],
      preferredDomains: [String],
      careerGoals: String,
      academicCgpa: Number,
      strengths: [String],
      weaknesses: [String]
    },
    recommendations: [recommendationItemSchema],
    readinessScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    aiModelUsed: { type: String, default: '' }
  },
  {
    timestamps: true,
    collection: 'CareerRecommendations'
  }
);

careerRecommendationSchema.index({ userId: 1, createdAt: -1 });

export const CareerRecommendation = mongoose.model('CareerRecommendation', careerRecommendationSchema);
