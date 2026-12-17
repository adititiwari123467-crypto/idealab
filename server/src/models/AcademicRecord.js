import mongoose from 'mongoose';

const academicRecordSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentProfile',
      required: true,
      index: true
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
      index: true
    },
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      index: true
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      index: true
    },
    assessmentType: {
      type: String,
      enum: ['internal', 'midterm', 'final', 'practical', 'quiz'],
      required: true
    },
    marksObtained: {
      type: Number,
      required: true,
      min: 0
    },
    maxMarks: {
      type: Number,
      required: true,
      min: 1
    },
    percentage: {
      type: Number,
      min: 0,
      max: 100
    },
    grade: {
      type: String,
      trim: true,
      default: ''
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    remarks: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true,
    collection: 'AcademicRecords'
  }
);

academicRecordSchema.pre('save', function (next) {
  if (this.maxMarks > 0) {
    this.percentage = Number(((this.marksObtained / this.maxMarks) * 100).toFixed(2));
    const p = this.percentage;
    if (!this.grade) {
      if (p >= 90) this.grade = 'O';
      else if (p >= 80) this.grade = 'A+';
      else if (p >= 70) this.grade = 'A';
      else if (p >= 60) this.grade = 'B+';
      else if (p >= 50) this.grade = 'B';
      else if (p >= 40) this.grade = 'C';
      else this.grade = 'F';
    }
  }
  next();
});

academicRecordSchema.index({ studentId: 1, semester: 1, subjectId: 1 });

export const AcademicRecord = mongoose.model('AcademicRecord', academicRecordSchema);
