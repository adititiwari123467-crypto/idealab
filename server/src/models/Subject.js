import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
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
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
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
    credits: {
      type: Number,
      min: 1,
      max: 10,
      default: 4
    },
    facultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FacultyProfile',
      index: true
    },
    syllabusTopics: {
      type: [String],
      default: []
    },
    isElective: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    collection: 'Subjects'
  }
);

subjectSchema.index({ courseId: 1, semester: 1 });

export const Subject = mongoose.model('Subject', subjectSchema);
