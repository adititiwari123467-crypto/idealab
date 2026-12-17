import mongoose from 'mongoose';

const questionTurnSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    category: {
      type: String,
      enum: ['Technical', 'HR', 'Behavioral', 'Coding', 'Resume-Based'],
      required: true
    },
    topic: { type: String, default: 'General' },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium'
    },
    questionText: { type: String, required: true },
    expectedKeyPoints: { type: [String], default: [] },
    userAnswer: { type: String, default: '' },
    answeredAt: { type: Date },
    evaluation: {
      relevanceScore: { type: Number, min: 0, max: 10 },
      clarityScore: { type: Number, min: 0, max: 10 },
      completenessScore: { type: Number, min: 0, max: 10 },
      overallScore: { type: Number, min: 0, max: 100 },
      strengths: { type: [String], default: [] },
      improvements: { type: [String], default: [] },
      improvedSampleAnswer: { type: String, default: '' }
    }
  },
  { _id: false }
);

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    targetRole: {
      type: String,
      required: true,
      trim: true
    },
    experienceLevel: {
      type: String,
      enum: ['Fresher / Intern', 'Junior (0-2 yrs)', 'Mid-Level (2-5 yrs)'],
      default: 'Fresher / Intern'
    },
    topics: {
      type: [String],
      default: ['DSA', 'OOP', 'Web Development']
    },
    interviewType: {
      type: String,
      enum: ['Technical', 'HR', 'Behavioral', 'Coding', 'Mixed', 'Resume-Based'],
      default: 'Mixed'
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume'
    },
    questions: [questionTurnSchema],
    averageScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    readinessLabel: {
      type: String,
      enum: ['Needs Practice', 'Developing', 'Interview Ready', 'Strong'],
      default: 'Needs Practice'
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress'
    },
    aiModelUsed: { type: String, default: '' }
  },
  {
    timestamps: true,
    collection: 'InterviewSessions'
  }
);

interviewSessionSchema.index({ userId: 1, createdAt: -1 });

export const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);
