import mongoose from 'mongoose';

const studentProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    enrollmentNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      index: true
    },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      index: true
    },
    semester: {
      type: Number,
      min: 1,
      max: 12,
      default: 1,
      index: true
    },
    batchYear: {
      type: Number,
      min: 2000,
      max: 2100,
      default: 2025
    },
    section: {
      type: String,
      trim: true,
      default: 'A'
    },
    mentorFacultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FacultyProfile',
      index: true
    },
    cgpa: {
      type: Number,
      min: 0,
      max: 10,
      default: 0
    },
    technicalSkills: {
      type: [String],
      default: []
    },
    softSkills: {
      type: [String],
      default: []
    },
    interests: {
      type: [String],
      default: []
    },
    preferredDomains: {
      type: [String],
      default: []
    },
    careerGoals: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    targetRole: {
      type: String,
      trim: true,
      default: ''
    },
    githubUrl: { type: String, trim: true, default: '' },
    linkedinUrl: { type: String, trim: true, default: '' },
    portfolioUrl: { type: String, trim: true, default: '' }
  },
  {
    timestamps: true,
    collection: 'StudentProfiles'
  }
);

studentProfileSchema.index({ departmentId: 1, semester: 1 });

export const StudentProfile = mongoose.model('StudentProfile', studentProfileSchema);
