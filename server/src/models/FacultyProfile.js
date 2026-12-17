import mongoose from 'mongoose';

const facultyProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    employeeId: {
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
    designation: {
      type: String,
      trim: true,
      default: 'Assistant Professor'
    },
    specialization: {
      type: [String],
      default: []
    },
    assignedSubjectIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject'
      }
    ],
    assignedStudentIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'StudentProfile'
      }
    ],
    officeHours: {
      type: String,
      trim: true,
      default: 'Mon-Fri 2:00 PM - 4:00 PM'
    }
  },
  {
    timestamps: true,
    collection: 'FacultyProfiles'
  }
);

export const FacultyProfile = mongoose.model('FacultyProfile', facultyProfileSchema);
