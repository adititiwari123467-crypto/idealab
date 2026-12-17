import mongoose from 'mongoose';

const examSchema = new mongoose.Schema(
  {
    title: {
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
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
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
    examType: {
      type: String,
      enum: ['internal', 'midterm', 'final', 'practical', 'quiz'],
      required: true
    },
    examDate: {
      type: Date,
      required: true,
      index: true
    },
    durationMinutes: {
      type: Number,
      default: 120
    },
    maxMarks: {
      type: Number,
      required: true,
      min: 1
    },
    venue: {
      type: String,
      trim: true,
      default: 'Main Examination Hall'
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true,
    collection: 'Exams'
  }
);

export const Exam = mongoose.model('Exam', examSchema);
