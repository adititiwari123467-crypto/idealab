import mongoose from 'mongoose';

const learningProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    roadmapId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LearningRoadmap',
      required: true,
      index: true
    },
    completedMilestoneIds: {
      type: [String],
      default: []
    },
    completionPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    hoursLogged: {
      type: Number,
      min: 0,
      default: 0
    },
    streakDays: {
      type: Number,
      min: 0,
      default: 0
    },
    notes: {
      type: Map,
      of: String,
      default: {}
    },
    lastActivityAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    collection: 'LearningProgress'
  }
);

learningProgressSchema.index({ userId: 1, roadmapId: 1 }, { unique: true });

export const LearningProgress = mongoose.model('LearningProgress', learningProgressSchema);
