import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  role: z.enum(['student', 'faculty', 'admin']).optional().default('student'),
  enrollmentNumber: z.string().max(40).optional(),
  employeeId: z.string().max(40).optional(),
  semester: z.coerce.number().int().min(1).max(12).optional()
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().max(25).optional(),
  themePreference: z.enum(['light', 'dark', 'system']).optional(),
  preferredAiModel: z.string().max(80).optional(),
  semester: z.coerce.number().int().min(1).max(12).optional(),
  section: z.string().max(10).optional(),
  cgpa: z.coerce.number().min(0).max(10).optional(),
  technicalSkills: z.array(z.string()).optional(),
  softSkills: z.array(z.string()).optional(),
  interests: z.array(z.string()).optional(),
  preferredDomains: z.array(z.string()).optional(),
  careerGoals: z.string().max(1000).optional(),
  targetRole: z.string().max(120).optional(),
  githubUrl: z.string().max(250).optional(),
  linkedinUrl: z.string().max(250).optional(),
  portfolioUrl: z.string().max(250).optional(),
  designation: z.string().max(100).optional(),
  specialization: z.array(z.string()).optional(),
  officeHours: z.string().max(120).optional()
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128)
});

export const attendanceMarkSchema = z.object({
  studentId: z.string().min(10),
  subjectId: z.string().min(10),
  date: z.string().min(8),
  semester: z.coerce.number().int().min(1).max(12).optional(),
  status: z.enum(['present', 'absent', 'late', 'excused']),
  remarks: z.string().max(300).optional()
});

export const recordMarksSchema = z.object({
  studentId: z.string().min(10),
  subjectId: z.string().min(10),
  examId: z.string().optional(),
  semester: z.coerce.number().int().min(1).max(12).optional(),
  assessmentType: z.enum(['internal', 'midterm', 'final', 'practical', 'quiz']),
  marksObtained: z.coerce.number().min(0),
  maxMarks: z.coerce.number().min(1),
  remarks: z.string().max(300).optional()
});

export const createAssignmentSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(5).max(3000),
  subjectId: z.string().min(10),
  semester: z.coerce.number().int().min(1).max(12),
  dueDate: z.string().min(8),
  maxScore: z.coerce.number().min(1).max(1000).optional(),
  targetStudentIds: z.array(z.string()).optional()
});

export const submitAssignmentSchema = z.object({
  submissionText: z.string().max(5000).optional(),
  submissionUrl: z.string().max(500).optional()
});

export const gradeSubmissionSchema = z.object({
  studentId: z.string().min(10),
  score: z.coerce.number().min(0),
  feedback: z.string().max(1000).optional()
});

export const createExamSchema = z.object({
  title: z.string().min(3).max(150),
  subjectId: z.string().min(10),
  courseId: z.string().min(10),
  semester: z.coerce.number().int().min(1).max(12),
  examType: z.enum(['internal', 'midterm', 'final', 'practical', 'quiz']),
  examDate: z.string().min(8),
  durationMinutes: z.coerce.number().min(15).max(480).optional(),
  maxMarks: z.coerce.number().min(1),
  venue: z.string().max(120).optional()
});

export const admissionEvaluateSchema = z.object({
  examName: z.enum(['JEE Main', 'JEE Advanced', 'CUET']),
  rank: z.coerce.number().int().min(1).optional(),
  percentile: z.coerce.number().min(0).max(100).optional(),
  score: z.coerce.number().min(0).max(1000).optional(),
  category: z.enum(['OPEN', 'OBC-NCL', 'EWS', 'SC', 'ST', 'PWD']).default('OPEN'),
  domicileState: z.string().min(2).max(80),
  preferredBranches: z.array(z.string()).default([]),
  maxAnnualBudgetInr: z.coerce.number().min(0).optional(),
  preferredLocations: z.array(z.string()).default([]),
  model: z.string().optional()
});

export const careerGenerateSchema = z.object({
  interests: z.array(z.string()).default([]),
  technicalSkills: z.array(z.string()).default([]),
  preferredDomains: z.array(z.string()).default([]),
  careerGoals: z.string().max(1000).default(''),
  academicCgpa: z.coerce.number().min(0).max(10).optional(),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  model: z.string().optional()
});

export const roadmapGenerateSchema = z.object({
  targetCareer: z.string().min(2).max(120),
  currentLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
  weeklyHoursAvailable: z.coerce.number().min(1).max(80).default(10),
  learningGoals: z.string().max(1000).default(''),
  existingSkills: z.array(z.string()).default([]),
  model: z.string().optional()
});

export const milestoneToggleSchema = z.object({
  milestoneId: z.string().min(1),
  completed: z.boolean(),
  hoursLoggedDelta: z.coerce.number().min(0).max(100).optional(),
  note: z.string().max(500).optional()
});

export const interviewStartSchema = z.object({
  targetRole: z.string().min(2).max(120),
  experienceLevel: z
    .enum(['Fresher / Intern', 'Junior (0-2 yrs)', 'Mid-Level (2-5 yrs)'])
    .default('Fresher / Intern'),
  topics: z.array(z.string()).min(1).default(['DSA', 'OOP', 'Web Development']),
  interviewType: z
    .enum(['Technical', 'HR', 'Behavioral', 'Coding', 'Mixed', 'Resume-Based'])
    .default('Mixed'),
  questionCount: z.coerce.number().int().min(1).max(10).default(5),
  resumeId: z.string().optional(),
  model: z.string().optional()
});

export const interviewAnswerSchema = z.object({
  questionId: z.string().min(1),
  userAnswer: z.string().min(5).max(8000),
  model: z.string().optional()
});

export const adminCreateUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  role: z.enum(['student', 'faculty', 'admin']),
  permissions: z.array(z.string()).optional(),
  departmentId: z.string().optional(),
  courseId: z.string().optional(),
  semester: z.coerce.number().int().min(1).max(12).optional()
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(['student', 'faculty', 'admin']).optional(),
  isActive: z.boolean().optional(),
  permissions: z.array(z.string()).optional()
});
