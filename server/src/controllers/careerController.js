import { StudentProfile } from '../models/StudentProfile.js';
import { CareerRecommendation } from '../models/CareerRecommendation.js';
import { generateCareerRecommendationsAi } from '../services/ai/careerAiService.js';
import { asyncHandler } from '../utils/apiError.js';

export const generateCareerRecommendations = asyncHandler(async (req, res) => {
  const studentProfile = await StudentProfile.findOne({ userId: req.user._id }).lean();

  const inputPayload = {
    interests: req.body.interests?.length ? req.body.interests : studentProfile?.interests || [],
    technicalSkills: req.body.technicalSkills?.length
      ? req.body.technicalSkills
      : studentProfile?.technicalSkills || [],
    preferredDomains: req.body.preferredDomains?.length
      ? req.body.preferredDomains
      : studentProfile?.preferredDomains || [],
    careerGoals: req.body.careerGoals || studentProfile?.careerGoals || '',
    academicCgpa:
      req.body.academicCgpa !== undefined ? req.body.academicCgpa : studentProfile?.cgpa || 0,
    strengths: req.body.strengths || [],
    weaknesses: req.body.weaknesses || [],
    semester: studentProfile?.semester || 1
  };

  const { data: aiResult, modelUsed } = await generateCareerRecommendationsAi({
    input: inputPayload,
    model: req.body.model || req.user.preferredAiModel
  });

  const saved = await CareerRecommendation.create({
    userId: req.user._id,
    inputSnapshot: inputPayload,
    recommendations: aiResult.recommendations,
    readinessScore: aiResult.readinessScore,
    aiModelUsed: modelUsed
  });

  res.status(201).json({
    success: true,
    message: 'AI career recommendations generated.',
    data: saved
  });
});

export const getCareerHistory = asyncHandler(async (req, res) => {
  const history = await CareerRecommendation.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();
  res.json({ success: true, data: history });
});
