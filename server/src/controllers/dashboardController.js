import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { FacultyProfile } from '../models/FacultyProfile.js';
import { Department } from '../models/Department.js';
import { Course } from '../models/Course.js';
import { Subject } from '../models/Subject.js';
import { Assignment } from '../models/Assignment.js';
import { Exam } from '../models/Exam.js';
import { ResumeAnalysis } from '../models/ResumeAnalysis.js';
import { CareerRecommendation } from '../models/CareerRecommendation.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';
import { LearningProgress } from '../models/LearningProgress.js';
import { InterviewSession } from '../models/InterviewSession.js';
import { Notification } from '../models/Notification.js';
import { College } from '../models/College.js';
import { analyzeStudentPerformance } from '../services/predictionService.js';
import { asyncHandler } from '../utils/apiError.js';

export const getDashboardOverview = asyncHandler(async (req, res) => {
  const user = req.user;
  const notifications = await Notification.find({ recipientUserId: user._id })
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();
  const unreadNotifications = await Notification.countDocuments({
    recipientUserId: user._id,
    isRead: false
  });

  if (user.role === 'student') {
    const profile = await StudentProfile.findOne({ userId: user._id })
      .populate('departmentId', 'name code')
      .populate('courseId', 'name code')
      .lean();

    if (!profile) {
      return res.json({
        success: true,
        data: { role: 'student', notifications, unreadNotifications, profileMissing: true }
      });
    }

    const [
      perf,
      latestResume,
      latestCareer,
      latestRoadmap,
      latestInterviews,
      upcomingAssignments,
      upcomingExams
    ] = await Promise.all([
      analyzeStudentPerformance(profile),
      ResumeAnalysis.findOne({ userId: user._id }).sort({ createdAt: -1 }).lean(),
      CareerRecommendation.findOne({ userId: user._id }).sort({ createdAt: -1 }).lean(),
      LearningRoadmap.findOne({ userId: user._id }).sort({ createdAt: -1 }).lean(),
      InterviewSession.find({ userId: user._id }).sort({ createdAt: -1 }).limit(5).lean(),
      Assignment.find({
        status: 'active',
        dueDate: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      })
        .populate('subjectId', 'name code')
        .sort({ dueDate: 1 })
        .limit(5)
        .lean(),
      Exam.find({ examDate: { $gte: new Date() } })
        .populate('subjectId', 'name code')
        .sort({ examDate: 1 })
        .limit(5)
        .lean()
    ]);

    let roadmapProgress = null;
    if (latestRoadmap) {
      roadmapProgress = await LearningProgress.findOne({
        userId: user._id,
        roadmapId: latestRoadmap._id
      }).lean();
    }

    const avgInterviewScore =
      latestInterviews.length > 0
        ? Math.round(
            latestInterviews.reduce((acc, s) => acc + (s.averageScore || 0), 0) /
              latestInterviews.length
          )
        : null;

    const careerReadinessIndicator = Math.round(
      ((latestResume?.overallScore || 50) * 0.3 +
        (latestCareer?.readinessScore || 55) * 0.3 +
        (roadmapProgress?.completionPercentage || 25) * 0.2 +
        (avgInterviewScore || 50) * 0.2)
    );

    return res.json({
      success: true,
      data: {
        role: 'student',
        profile,
        kpis: {
          cgpa: profile.cgpa || 0,
          averageMarksPct: perf.metrics.averageMarksPct,
          attendancePct: perf.metrics.overallAttendancePct,
          resumeScore: latestResume?.overallScore ?? null,
          careerReadinessScore: careerReadinessIndicator,
          learningProgressPct: roadmapProgress?.completionPercentage ?? 0,
          interviewAvgScore: avgInterviewScore
        },
        performanceSummary: {
          riskLevel: perf.prediction.riskLevel,
          predictedNextScorePct: perf.prediction.predictedNextScorePct,
          hasSufficientData: perf.dataSufficiency.hasSufficientData,
          subjectBreakdown: perf.subjectBreakdown,
          semesterTrend: perf.semesterTrend,
          attendanceTrend: perf.attendanceTrend
        },
        upcomingTasks: upcomingAssignments.map((a) => ({
          id: a._id,
          title: a.title,
          subject: a.subjectId?.name || 'General',
          dueDate: a.dueDate,
          submitted: a.submissions.some((s) => s.studentId.toString() === profile._id.toString())
        })),
        upcomingExams,
        aiHighlights: {
          topCareers: (latestCareer?.recommendations || []).slice(0, 3),
          activeRoadmapTitle: latestRoadmap?.targetCareer || null,
          roadmapMilestonesTotal: latestRoadmap?.milestones?.length || 0,
          roadmapMilestonesDone: roadmapProgress?.completedMilestoneIds?.length || 0
        },
        recentActivities: [
          ...(latestResume
            ? [
                {
                  type: 'resume',
                  title: `Resume analyzed (${latestResume.overallScore}/100)`,
                  timestamp: latestResume.createdAt
                }
              ]
            : []),
          ...(latestCareer
            ? [
                {
                  type: 'career',
                  title: `Top match: ${latestCareer.recommendations?.[0]?.careerTitle || 'Career Path'}`,
                  timestamp: latestCareer.createdAt
                }
              ]
            : []),
          ...(latestInterviews[0]
            ? [
                {
                  type: 'interview',
                  title: `Mock interview (${latestInterviews[0].targetRole})`,
                  timestamp: latestInterviews[0].createdAt
                }
              ]
            : [])
        ],
        notifications,
        unreadNotifications
      }
    });
  }

  if (user.role === 'faculty') {
    const facultyProfile = await FacultyProfile.findOne({ userId: user._id })
      .populate('departmentId', 'name code')
      .populate('assignedSubjectIds', 'name code semester')
      .lean();

    const students = await StudentProfile.find(
      facultyProfile?.assignedStudentIds?.length
        ? { _id: { $in: facultyProfile.assignedStudentIds } }
        : facultyProfile?.departmentId
        ? { departmentId: facultyProfile.departmentId._id }
        : {}
    )
      .populate('userId', 'name email')
      .limit(20)
      .lean();

    const assignments = await Assignment.find({ assignedBy: user._id })
      .populate('subjectId', 'name code')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();

    return res.json({
      success: true,
      data: {
        role: 'faculty',
        profile: facultyProfile,
        kpis: {
          assignedStudentsCount: students.length,
          assignedSubjectsCount: facultyProfile?.assignedSubjectIds?.length || 0,
          activeAssignmentsCount: assignments.filter((a) => a.status === 'active').length,
          totalSubmissionsReceived: assignments.reduce(
            (sum, a) => sum + (a.submissions?.length || 0),
            0
          )
        },
        students,
        recentAssignments: assignments,
        notifications,
        unreadNotifications
      }
    });
  }

  // Admin dashboard
  const [
    totalUsers,
    totalStudents,
    totalFaculty,
    totalDepartments,
    totalCourses,
    totalSubjects,
    totalColleges,
    totalResumesAnalyzed,
    totalInterviews,
    departments
  ] = await Promise.all([
    User.countDocuments(),
    StudentProfile.countDocuments(),
    FacultyProfile.countDocuments(),
    Department.countDocuments(),
    Course.countDocuments(),
    Subject.countDocuments(),
    College.countDocuments(),
    ResumeAnalysis.countDocuments(),
    InterviewSession.countDocuments(),
    Department.find().lean()
  ]);

  const deptDistribution = await Promise.all(
    departments.map(async (d) => ({
      name: d.code,
      fullName: d.name,
      students: await StudentProfile.countDocuments({ departmentId: d._id }),
      subjects: await Subject.countDocuments({ departmentId: d._id })
    }))
  );

  return res.json({
    success: true,
    data: {
      role: 'admin',
      kpis: {
        totalUsers,
        totalStudents,
        totalFaculty,
        totalDepartments,
        totalCourses,
        totalSubjects,
        totalColleges,
        totalResumesAnalyzed,
        totalInterviews
      },
      deptDistribution,
      notifications,
      unreadNotifications
    }
  });
});
