import { StudentProfile } from '../models/StudentProfile.js';
import { FacultyProfile } from '../models/FacultyProfile.js';
import { analyzeStudentPerformance } from '../services/predictionService.js';
import { generatePerformanceInsightsAi } from '../services/ai/performanceAiService.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

export const getPerformanceAnalysis = asyncHandler(async (req, res) => {
  let studentProfile;
  if (req.user.role === 'student') {
    studentProfile = await StudentProfile.findOne({ userId: req.user._id }).populate(
      'userId',
      'name email'
    );
  } else {
    const targetId = req.query.studentId;
    if (!targetId) {
      throw new ApiError(400, 'Please provide a studentId query parameter.', 'STUDENT_REQUIRED');
    }
    studentProfile = await StudentProfile.findById(targetId).populate('userId', 'name email');
  }

  if (!studentProfile) {
    throw new ApiError(404, 'Student profile not found.', 'STUDENT_NOT_FOUND');
  }

  const analysis = await analyzeStudentPerformance(studentProfile);
  res.json({
    success: true,
    data: {
      student: {
        id: studentProfile._id,
        name: studentProfile.userId?.name,
        enrollmentNumber: studentProfile.enrollmentNumber,
        semester: studentProfile.semester
      },
      ...analysis
    }
  });
});

export const generatePerformanceImprovementPlan = asyncHandler(async (req, res) => {
  let studentProfile;
  if (req.user.role === 'student') {
    studentProfile = await StudentProfile.findOne({ userId: req.user._id });
  } else if (req.body.studentId) {
    studentProfile = await StudentProfile.findById(req.body.studentId);
  }

  if (!studentProfile) {
    throw new ApiError(404, 'Student profile not found.', 'STUDENT_NOT_FOUND');
  }

  const stats = await analyzeStudentPerformance(studentProfile);
  const { data: aiPlan, modelUsed } = await generatePerformanceInsightsAi({
    stats: {
      dataSufficiency: stats.dataSufficiency,
      metrics: stats.metrics,
      prediction: stats.prediction,
      weakSubjects: stats.weakSubjects,
      strongSubjects: stats.strongSubjects
    },
    model: req.body.model || req.user.preferredAiModel
  });

  res.json({
    success: true,
    data: {
      aiPlan,
      modelUsed,
      statisticalSnapshot: stats
    }
  });
});

export const getCohortSupportMonitor = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'faculty') {
    const faculty = await FacultyProfile.findOne({ userId: req.user._id }).lean();
    if (faculty?.assignedStudentIds?.length) {
      filter._id = { $in: faculty.assignedStudentIds };
    } else if (faculty?.departmentId) {
      filter.departmentId = faculty.departmentId;
    }
  }

  const students = await StudentProfile.find(filter)
    .populate('userId', 'name email')
    .limit(30);

  const cohortResults = await Promise.all(
    students.map(async (s) => {
      const perf = await analyzeStudentPerformance(s);
      return {
        studentId: s._id,
        name: s.userId?.name || 'Student',
        enrollmentNumber: s.enrollmentNumber,
        semester: s.semester,
        averageMarksPct: perf.metrics.averageMarksPct,
        overallAttendancePct: perf.metrics.overallAttendancePct,
        predictedNextScorePct: perf.prediction.predictedNextScorePct,
        riskLevel: perf.prediction.riskLevel,
        requiresSupport: perf.prediction.requiresSupport,
        hasSufficientData: perf.dataSufficiency.hasSufficientData
      };
    })
  );

  res.json({
    success: true,
    data: cohortResults
  });
});
