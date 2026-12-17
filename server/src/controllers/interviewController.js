import { InterviewSession } from '../models/InterviewSession.js';
import { Resume } from '../models/Resume.js';
import {
  generateInterviewQuestionsAi,
  evaluateInterviewAnswerAi
} from '../services/ai/interviewAiService.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

export const startInterviewSession = asyncHandler(async (req, res) => {
  const {
    targetRole,
    experienceLevel = 'Fresher / Intern',
    topics = ['DSA', 'OOP', 'Web Development'],
    interviewType = 'Mixed',
    questionCount = 5,
    resumeId,
    model
  } = req.body;

  let resumeSummary = '';
  if (resumeId) {
    const resume = await Resume.findOne({ _id: resumeId, userId: req.user._id }).lean();
    if (resume) {
      resumeSummary = resume.extractedTextRedacted.slice(0, 2500);
    }
  }

  const { data: aiQuestions, modelUsed } = await generateInterviewQuestionsAi({
    input: {
      targetRole,
      experienceLevel,
      topics,
      interviewType,
      questionCount,
      resumeSummary: resumeSummary || undefined
    },
    model: model || req.user.preferredAiModel
  });

  const session = await InterviewSession.create({
    userId: req.user._id,
    targetRole,
    experienceLevel,
    topics,
    interviewType,
    resumeId: resumeId || undefined,
    questions: aiQuestions.questions,
    aiModelUsed: modelUsed
  });

  res.status(201).json({
    success: true,
    message: 'Mock interview session created.',
    data: session
  });
});

export const submitInterviewAnswer = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const { questionId, userAnswer, model } = req.body;

  const session = await InterviewSession.findOne({ _id: sessionId, userId: req.user._id });
  if (!session) throw new ApiError(404, 'Interview session not found.', 'SESSION_NOT_FOUND');

  const question = session.questions.find((q) => q.questionId === questionId);
  if (!question) throw new ApiError(404, 'Question not found in this session.', 'QUESTION_NOT_FOUND');

  const { data: evaluation, modelUsed } = await evaluateInterviewAnswerAi({
    targetRole: session.targetRole,
    experienceLevel: session.experienceLevel,
    question,
    userAnswer,
    model: model || req.user.preferredAiModel
  });

  question.userAnswer = userAnswer;
  question.answeredAt = new Date();
  question.evaluation = evaluation;
  session.aiModelUsed = modelUsed;

  const answered = session.questions.filter((q) => q.evaluation?.overallScore !== undefined);
  if (answered.length > 0) {
    const avg = Math.round(
      answered.reduce((acc, q) => acc + q.evaluation.overallScore, 0) / answered.length
    );
    session.averageScore = avg;
    session.readinessLabel =
      avg >= 82
        ? 'Strong'
        : avg >= 68
        ? 'Interview Ready'
        : avg >= 50
        ? 'Developing'
        : 'Needs Practice';
  }

  if (answered.length === session.questions.length) {
    session.status = 'completed';
  }

  await session.save();

  res.json({
    success: true,
    message: 'Answer evaluated by AI interviewer.',
    data: {
      question,
      averageScore: session.averageScore,
      readinessLabel: session.readinessLabel,
      status: session.status
    }
  });
});

export const getInterviewSessions = asyncHandler(async (req, res) => {
  const sessions = await InterviewSession.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(15)
    .lean();
  res.json({ success: true, data: sessions });
});
