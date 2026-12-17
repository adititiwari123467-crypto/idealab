import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true
    },
    degreeType: {
      type: String,
      enum: ['B.Tech', 'B.E.', 'B.Sc', 'BCA', 'M.Tech', 'MCA', 'MBA', 'Other'],
      default: 'B.Tech'
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true
    },
    durationSemesters: {
      type: Number,
      min: 1,
      max: 12,
      default: 8
    },
    totalCredits: {
      type: Number,
      min: 1,
      default: 160
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: 'Courses'
  }
);

export const Course = mongoose.model('Course', courseSchema);
