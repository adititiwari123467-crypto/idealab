import fs from 'fs/promises';
import { Resume } from '../models/Resume.js';
import { ResumeAnalysis } from '../models/ResumeAnalysis.js';
import {
  extractResumeTextFromFile,
  redactPersonalInfo,
  extractStructuredSections,
  computeDeterministicResumeBaseline
} from '../services/resumeParserService.js';
import { generateResumeAiAnalysis } from '../services/ai/resumeAiService.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

export const uploadAndAnalyzeResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload a PDF or DOCX resume file.', 'FILE_REQUIRED');
  }

  const { targetRole = 'Software Developer', jobDescription = '', model } = req.body;
  const filePath = req.file.path;

  let rawText = '';
  try {
    rawText = await extractResumeTextFromFile(filePath, req.file.originalname);
  } catch (err) {
    await fs.unlink(filePath).catch(() => {});
    throw new ApiError(
      400,
      `Could not extract readable text from the uploaded file: ${err.message}`,
      'RESUME_PARSE_FAILED'
    );
  }

  if (!rawText || rawText.trim().length < 40) {
    await fs.unlink(filePath).catch(() => {});
    throw new ApiError(
      400,
      'Uploaded resume appears to contain insufficient extractable text (scanned image PDFs without OCR are not supported).',
      'INSUFFICIENT_RESUME_TEXT'
    );
  }

  const { redactedText, piiRedactedCount } = redactPersonalInfo(rawText);
  const parsedSections = extractStructuredSections(redactedText);

  const resume = await Resume.create({
    userId: req.user._id,
    originalFileName: req.file.originalname,
    storedFileName: req.file.filename,
    mimeType: req.file.mimetype,
    fileSizeBytes: req.file.size,
    extractedTextRedacted: redactedText,
    parsedSections,
    piiRedactedCount
  });

  const baseline = computeDeterministicResumeBaseline(redactedText, jobDescription);

  let analysisPayload = {
    userId: req.user._id,
    resumeId: resume._id,
    targetRole,
    jobDescriptionExcerpt: jobDescription.slice(0, 1500),
    overallScore: baseline.overallScore,
    atsCompatibilityScore: baseline.atsCompatibilityScore,
    scoreBreakdown: baseline.scoreBreakdown,
    technicalSkillsDetected: baseline.technicalSkillsDetected,
    softSkillsDetected: baseline.softSkillsDetected,
    missingKeywords: baseline.missingKeywords,
    strengths: [
      `Detected ${baseline.technicalSkillsDetected.length} technical skills and ${baseline.actionVerbsCount} strong action verbs.`,
      `Word count (${baseline.wordCount}) and core sections evaluated by deterministic ATS parser.`
    ],
    weaknesses:
      baseline.missingKeywords.length > 0
        ? [`Missing JD keywords: ${baseline.missingKeywords.join(', ')}`]
        : ['Consider adding quantified impact metrics (%, x, $) to project and experience bullets.'],
    improvedBulletSuggestions: [],
    jdMatchSummary:
      'Deterministic ATS & keyword baseline completed. Connect Gemini AI for deep bullet rewrites and contextual evaluation.',
    aiModelUsed: '',
    analysisStatus: 'baseline_only'
  };

  let aiWarning = null;
  try {
    const { data: aiData, modelUsed } = await generateResumeAiAnalysis({
      redactedText,
      targetRole,
      jobDescription,
      baselineMetrics: baseline,
      model: model || req.user.preferredAiModel
    });

    analysisPayload = {
      ...analysisPayload,
      ...aiData,
      aiModelUsed: modelUsed,
      analysisStatus: 'ai_enriched'
    };
  } catch (err) {
    aiWarning = err.message;
  }

  const analysis = await ResumeAnalysis.create(analysisPayload);

  res.status(201).json({
    success: true,
    message:
      analysis.analysisStatus === 'ai_enriched'
        ? 'Resume uploaded and analyzed with Gemini AI.'
        : 'Resume uploaded and scored with deterministic ATS parser (AI enrichment unavailable).',
    data: {
      resume: {
        id: resume._id,
        originalFileName: resume.originalFileName,
        piiRedactedCount: resume.piiRedactedCount,
        parsedSections: resume.parsedSections,
        createdAt: resume.createdAt
      },
      analysis,
      aiWarning
    }
  });
});

export const reanalyzeExistingResume = asyncHandler(async (req, res) => {
  const { resumeId } = req.params;
  const { targetRole = 'Software Developer', jobDescription = '', model } = req.body;

  const resume = await Resume.findOne({ _id: resumeId, userId: req.user._id });
  if (!resume) {
    throw new ApiError(404, 'Resume not found.', 'RESUME_NOT_FOUND');
  }

  const baseline = computeDeterministicResumeBaseline(resume.extractedTextRedacted, jobDescription);
  const { data: aiData, modelUsed } = await generateResumeAiAnalysis({
    redactedText: resume.extractedTextRedacted,
    targetRole,
    jobDescription,
    baselineMetrics: baseline,
    model: model || req.user.preferredAiModel
  });

  const analysis = await ResumeAnalysis.create({
    userId: req.user._id,
    resumeId: resume._id,
    targetRole,
    jobDescriptionExcerpt: jobDescription.slice(0, 1500),
    ...aiData,
    aiModelUsed: modelUsed,
    analysisStatus: 'ai_enriched'
  });

  res.status(201).json({
    success: true,
    data: analysis
  });
});

export const listMyResumesAndAnalyses = asyncHandler(async (req, res) => {
  const [resumes, analyses] = await Promise.all([
    Resume.find({ userId: req.user._id })
      .select('-extractedTextRedacted')
      .sort({ createdAt: -1 })
      .lean(),
    ResumeAnalysis.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(20).lean()
  ]);

  res.json({
    success: true,
    data: { resumes, analyses }
  });
});

export const deleteResume = asyncHandler(async (req, res) => {
  const { resumeId } = req.params;
  const resume = await Resume.findOneAndDelete({ _id: resumeId, userId: req.user._id });
  if (!resume) throw new ApiError(404, 'Resume not found.', 'RESUME_NOT_FOUND');

  await ResumeAnalysis.deleteMany({ resumeId: resume._id, userId: req.user._id });
  res.json({ success: true, message: 'Resume and associated analyses deleted securely.' });
});
