import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentProfile',
      required: true
    },
    submittedAt: {
      type: Date,
      default: Date.now
    },
    submissionText: {
      type: String,
      trim: true,
      default: ''
    },
    submissionUrl: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['submitted', 'graded', 'late'],
      default: 'submitted'
    },
    score: {
      type: Number,
      min: 0
    },
    feedback: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { _id: false }
);

const assignmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
      index: true
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      index: true
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    dueDate: {
      type: Date,
      required: true,
      index: true
    },
    maxScore: {
      type: Number,
      default: 100,
      min: 1
    },
    targetStudentIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'StudentProfile'
      }
    ],
    submissions: [submissionSchema],
    status: {
      type: String,
      enum: ['active', 'closed', 'draft'],
      default: 'active'
    }
  },
  {
    timestamps: true,
    collection: 'Assignments'
  }
);

export const Assignment = mongoose.model('Assignment', assignmentSchema);
