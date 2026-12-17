import { jsPDF } from 'jspdf';

function addSectionHeader(doc, text, y) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(91, 33, 182);
  doc.text(text, 14, y);
  doc.setDrawColor(210, 214, 225);
  doc.line(14, y + 2, 196, y + 2);
  return y + 8;
}

function addWrappedText(doc, text, x, y, maxWidth = 180, lineHeight = 5.5) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(40, 46, 65);
  const lines = doc.splitTextToSize(String(text || ''), maxWidth);
  for (const line of lines) {
    if (y > 275) {
      doc.addPage();
      y = 20;
    }
    doc.text(line, x, y);
    y += lineHeight;
  }
  return y;
}

export function exportAcademicProgressPdf(report) {
  const doc = new jsPDF();
  const { student, analytics, generatedAt } = report;

  doc.setFillColor(11, 17, 38);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('Career Intelligence Platform — Academic Progress Report', 14, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(190, 205, 245);
  doc.text(`Generated: ${new Date(generatedAt).toLocaleString()}`, 14, 23);

  let y = 44;
  y = addSectionHeader(doc, 'Student Summary', y);
  y = addWrappedText(
    doc,
    `Name: ${student?.userId?.name || 'N/A'} | Enrollment: ${student?.enrollmentNumber || 'N/A'} | Semester: ${student?.semester || 'N/A'} | CGPA: ${student?.cgpa ?? 'N/A'}`,
    14,
    y
  );
  y += 4;

  y = addSectionHeader(doc, 'Performance & Attendance Metrics', y);
  y = addWrappedText(
    doc,
    `Overall Attendance: ${analytics?.metrics?.overallAttendancePct ?? 'N/A'}% | Average Assessment Score: ${analytics?.metrics?.averageMarksPct ?? 'N/A'}% | Assignment Completion: ${analytics?.metrics?.assignmentCompletionPct ?? 'N/A'}%`,
    14,
    y
  );
  y = addWrappedText(
    doc,
    `Predicted Next Score: ${analytics?.prediction?.predictedNextScorePct ?? 'Insufficient Data'}% | Risk Status: ${analytics?.prediction?.riskLevel || 'N/A'} | Data Sufficiency: ${analytics?.dataSufficiency?.confidenceLabel || 'N/A'}`,
    14,
    y
  );
  y += 4;

  y = addSectionHeader(doc, 'Subject-Wise Breakdown', y);
  for (const subj of analytics?.subjectBreakdown || []) {
    y = addWrappedText(
      doc,
      `• ${subj.subjectCode} ${subj.subjectName}: ${subj.averagePercentage}% Avg (${subj.status}) | Attendance: ${subj.attendancePercentage ?? 'N/A'}%`,
      16,
      y
    );
  }

  doc.save(`academic-progress-${student?.enrollmentNumber || 'report'}.pdf`);
}

export function exportResumeAnalysisPdf(analysis) {
  const doc = new jsPDF();

  doc.setFillColor(11, 17, 38);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('AI Resume Intelligence & ATS Report', 14, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(190, 205, 245);
  doc.text(`Target Role: ${analysis.targetRole} | Status: ${analysis.analysisStatus}`, 14, 23);

  let y = 44;
  y = addSectionHeader(doc, 'Scores & Breakdown', y);
  y = addWrappedText(
    doc,
    `Overall Score: ${analysis.overallScore}/100 | ATS Compatibility: ${analysis.atsCompatibilityScore}/100`,
    14,
    y
  );
  y = addWrappedText(
    doc,
    `Skills Match: ${analysis.scoreBreakdown?.skillsMatch ?? 0} | Experience Impact: ${analysis.scoreBreakdown?.experienceImpact ?? 0} | Formatting: ${analysis.scoreBreakdown?.atsFormatting ?? 0} | Projects: ${analysis.scoreBreakdown?.projectQuality ?? 0}`,
    14,
    y
  );
  y += 4;

  y = addSectionHeader(doc, 'JD Match Summary', y);
  y = addWrappedText(doc, analysis.jdMatchSummary, 14, y);
  y += 4;

  y = addSectionHeader(doc, 'Detected Skills & Missing Keywords', y);
  y = addWrappedText(
    doc,
    `Technical Skills: ${(analysis.technicalSkillsDetected || []).join(', ') || 'None detected'}`,
    14,
    y
  );
  y = addWrappedText(
    doc,
    `Missing Keywords: ${(analysis.missingKeywords || []).join(', ') || 'None flagged'}`,
    14,
    y
  );
  y += 4;

  if (analysis.improvedBulletSuggestions?.length) {
    y = addSectionHeader(doc, 'AI Bullet Improvement Suggestions', y);
    for (const b of analysis.improvedBulletSuggestions) {
      y = addWrappedText(doc, `• Suggestion: ${b.improvedSuggestion}`, 16, y);
      y = addWrappedText(doc, `  Rationale: ${b.rationale}`, 18, y);
    }
  }

  doc.save(`resume-analysis-${Date.now()}.pdf`);
}
