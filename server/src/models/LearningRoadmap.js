import mongoose from 'mongoose';

const milestoneSchema = new mongoose.Schema(
  {
    milestoneId: { type: String, required: true },
    phase: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Interview & Portfolio'],
      required: true
    },
    weekNumber: { type: Number, min: 1 },
    monthNumber: { type: Number, min: 1 },
    title: { type: String, required: true },
    description: { type: String, required: true },
    skillsCovered: { type: [String], default: [] },
    resources: [
      {
        title: String,
        type: { type: String, default: 'Documentation' },
        urlOrPlatform: String
      }
    ],
    practicalProject: { type: String, default: '' },
    estimatedHours: { type: Number, default: 6 }
  },
  { _id: false }
);

const learningRoadmapSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    targetCareer: {
      type: String,
      required: true,
      trim: true
    },
    currentLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner'
    },
    weeklyHoursAvailable: {
      type: Number,
      min: 1,
      max: 80,
      default: 10
    },
    learningGoals: {
      type: String,
      trim: true,
      default: ''
    },
    identifiedSkillGaps: {
      type: [String],
      default: []
    },
    weeklyTargets: {
      type: [String],
      default: []
    },
    monthlyTargets: {
      type: [String],
      default: []
    },
    milestones: [milestoneSchema],
    aiModelUsed: { type: String, default: '' },
    version: { type: Number, default: 1 }
  },
  {
    timestamps: true,
    collection: 'LearningRoadmaps'
  }
);

learningRoadmapSchema.index({ userId: 1, createdAt: -1 });

export const LearningRoadmap = mongoose.model('LearningRoadmap', learningRoadmapSchema);
