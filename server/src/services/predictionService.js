import { Attendance } from '../models/Attendance.js';
import { AcademicRecord } from '../models/AcademicRecord.js';
import { Assignment } from '../models/Assignment.js';

/**
 * Computes simple OLS slope on sequential percentages to detect upward/downward trend.
 */
function computeLinearTrend(values) {
  const n = values.length;
  if (n < 2) return 0;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i += 1) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return 0;
  return Number(((n * sumXY - sumX * sumY) / denom).toFixed(2));
}

export async function analyzeStudentPerformance(studentProfile) {
  const studentId = studentProfile._id;

  const [attendanceDocs, academicDocs, assignments] = await Promise.all([
    Attendance.find({ studentId }).populate('subjectId', 'name code semester').sort({ date: 1 }),
    AcademicRecord.find({ studentId })
      .populate('subjectId', 'name code semester credits')
      .sort({ semester: 1, createdAt: 1 }),
    Assignment.find({
      $or: [{ targetStudentIds: studentId }, { targetStudentIds: { $size: 0 } }]
    }).populate('subjectId', 'name code')
  ]);

  // Attendance statistics
  const totalAttendanceClasses = attendanceDocs.length;
  const attendedCount = attendanceDocs.filter(
    (a) => a.status === 'present' || a.status === 'late' || a.status === 'excused'
  ).length;
  const overallAttendancePct =
    totalAttendanceClasses > 0
      ? Number(((attendedCount / totalAttendanceClasses) * 100).toFixed(1))
      : null;

  // Monthly / chronological attendance trend
  const attendanceByMonthMap = new Map();
  for (const doc of attendanceDocs) {
    const key = new Date(doc.date).toISOString().slice(0, 7);
    const entry = attendanceByMonthMap.get(key) || { month: key, present: 0, total: 0 };
    entry.total += 1;
    if (doc.status === 'present' || doc.status === 'late' || doc.status === 'excused') {
      entry.present += 1;
    }
    attendanceByMonthMap.set(key, entry);
  }
  const attendanceTrend = Array.from(attendanceByMonthMap.values()).map((m) => ({
    month: m.month,
    attendancePercentage: Number(((m.present / m.total) * 100).toFixed(1)),
    classes: m.total
  }));

  // Academic marks statistics
  const subjectMap = new Map();
  const semesterMap = new Map();
  const sequentialPercentages = [];

  for (const rec of academicDocs) {
    const pct =
      typeof rec.percentage === 'number'
        ? rec.percentage
        : Number(((rec.marksObtained / rec.maxMarks) * 100).toFixed(2));
    sequentialPercentages.push(pct);

    const subjId = rec.subjectId?._id?.toString() || 'unknown';
    const subjName = rec.subjectId?.name || 'Unknown Subject';
    const subjCode = rec.subjectId?.code || 'N/A';

    const sEntry = subjectMap.get(subjId) || {
      subjectId: subjId,
      subjectName: subjName,
      subjectCode: subjCode,
      scores: [],
      assessments: 0
    };
    sEntry.scores.push(pct);
    sEntry.assessments += 1;
    subjectMap.set(subjId, sEntry);

    const semKey = `Sem ${rec.semester}`;
    const semEntry = semesterMap.get(rec.semester) || {
      semester: rec.semester,
      label: semKey,
      scores: []
    };
    semEntry.scores.push(pct);
    semesterMap.set(rec.semester, semEntry);
  }

  const subjectBreakdown = Array.from(subjectMap.values()).map((s) => {
    const avg = Number((s.scores.reduce((a, b) => a + b, 0) / s.scores.length).toFixed(1));
    const subjAttendance = attendanceDocs.filter(
      (a) => a.subjectId?._id?.toString() === s.subjectId
    );
    const subjAttended = subjAttendance.filter(
      (a) => a.status === 'present' || a.status === 'late' || a.status === 'excused'
    ).length;
    const attendancePct =
      subjAttendance.length > 0
        ? Number(((subjAttended / subjAttendance.length) * 100).toFixed(1))
        : null;

    return {
      subjectId: s.subjectId,
      subjectName: s.subjectName,
      subjectCode: s.subjectCode,
      averagePercentage: avg,
      assessmentCount: s.assessments,
      attendancePercentage: attendancePct,
      status: avg >= 80 ? 'Strong' : avg >= 60 ? 'Average' : 'Needs Support'
    };
  });

  const semesterTrend = Array.from(semesterMap.values())
    .sort((a, b) => a.semester - b.semester)
    .map((sem) => ({
      semester: sem.semester,
      label: sem.label,
      averagePercentage: Number(
        (sem.scores.reduce((a, b) => a + b, 0) / sem.scores.length).toFixed(1)
      ),
      assessmentsCount: sem.scores.length
    }));

  // Assignment completion
  const totalAssignments = assignments.length;
  const submittedAssignments = assignments.filter((a) =>
    a.submissions.some((sub) => sub.studentId.toString() === studentId.toString())
  ).length;
  const assignmentCompletionPct =
    totalAssignments > 0
      ? Number(((submittedAssignments / totalAssignments) * 100).toFixed(1))
      : null;

  // Data sufficiency check (transparent statistical requirement)
  const missingRequirements = [];
  if (academicDocs.length < 3) {
    missingRequirements.push(`At least 3 graded assessments required (currently ${academicDocs.length}).`);
  }
  if (totalAttendanceClasses < 5) {
    missingRequirements.push(`At least 5 attendance records required (currently ${totalAttendanceClasses}).`);
  }
  if (subjectBreakdown.length < 2) {
    missingRequirements.push(`Records across at least 2 subjects required (currently ${subjectBreakdown.length}).`);
  }

  const hasSufficientData = missingRequirements.length === 0;

  const averageMarksPct =
    sequentialPercentages.length > 0
      ? Number(
          (sequentialPercentages.reduce((a, b) => a + b, 0) / sequentialPercentages.length).toFixed(1)
        )
      : null;
  const trendSlope = computeLinearTrend(sequentialPercentages);

  const weakSubjects = subjectBreakdown.filter((s) => s.averagePercentage < 60);
  const strongSubjects = subjectBreakdown.filter((s) => s.averagePercentage >= 80);

  // Transparent weighted model (only reliable when hasSufficientData === true)
  let predictedScore = null;
  let confidenceInterval = null;
  let riskLevel = 'Insufficient Data';
  let confidenceLabel = 'Insufficient Data';
  let requiresSupport = false;

  if (averageMarksPct !== null) {
    const attFactor = overallAttendancePct !== null ? overallAttendancePct : 75;
    const assignFactor = assignmentCompletionPct !== null ? assignmentCompletionPct : 75;
    // Weighted blend: 65% historical marks + 20% attendance + 15% assignment completion + dampened trend
    const rawPredicted =
      averageMarksPct * 0.65 + attFactor * 0.2 + assignFactor * 0.15 + Math.max(-6, Math.min(6, trendSlope * 1.5));
    predictedScore = Number(Math.max(0, Math.min(100, rawPredicted)).toFixed(1));

    const margin = hasSufficientData ? 6.5 : 14;
    confidenceInterval = {
      low: Number(Math.max(0, predictedScore - margin).toFixed(1)),
      high: Number(Math.min(100, predictedScore + margin).toFixed(1))
    };

    if (!hasSufficientData) {
      confidenceLabel = 'Low (Insufficient Historical Data)';
      riskLevel = predictedScore < 55 ? 'Potential Risk (Low Confidence)' : 'Preliminary Estimate';
    } else {
      confidenceLabel = academicDocs.length >= 6 ? 'High (Statistical Fit)' : 'Moderate';
      if (predictedScore < 55 || (overallAttendancePct !== null && overallAttendancePct < 70) || weakSubjects.length >= 2) {
        riskLevel = 'High Support Needed';
        requiresSupport = true;
      } else if (predictedScore < 70 || weakSubjects.length === 1 || (overallAttendancePct !== null && overallAttendancePct < 75)) {
        riskLevel = 'Moderate Watch';
        requiresSupport = true;
      } else {
        riskLevel = 'On Track';
      }
    }
  }

  return {
    dataSufficiency: {
      hasSufficientData,
      assessmentCount: academicDocs.length,
      attendanceRecordCount: totalAttendanceClasses,
      subjectCount: subjectBreakdown.length,
      confidenceLabel,
      missingRequirements
    },
    metrics: {
      overallAttendancePct,
      averageMarksPct,
      assignmentCompletionPct,
      submittedAssignments,
      totalAssignments,
      trendSlopePerAssessment: trendSlope,
      cgpa: studentProfile.cgpa || 0
    },
    prediction: {
      predictedNextScorePct: predictedScore,
      confidenceInterval,
      riskLevel,
      requiresSupport,
      methodology:
        'Transparent weighted composite (65% assessment average, 20% attendance rate, 15% assignment completion, plus dampened OLS trend slope).'
    },
    weakSubjects,
    strongSubjects,
    subjectBreakdown,
    semesterTrend,
    attendanceTrend
  };
}
