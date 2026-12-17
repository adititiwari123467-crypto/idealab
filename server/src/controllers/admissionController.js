import { AdmissionProfile } from '../models/AdmissionProfile.js';
import { College } from '../models/College.js';
import { CutoffRecord } from '../models/CutoffRecord.js';
import { evaluateAdmissionMatches } from '../services/admissionEngineService.js';
import { generateAdmissionGuidance } from '../services/ai/admissionAiService.js';
import { asyncHandler } from '../utils/apiError.js';

export const getCollegesAndCutoffs = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.examName) filter.acceptedExams = req.query.examName;
  if (req.query.state) filter.state = new RegExp(req.query.state, 'i');
  if (req.query.institutionType) filter.institutionType = req.query.institutionType;

  const colleges = await College.find(filter).sort({ nirfRank: 1, name: 1 }).lean();
  const cutoffs = await CutoffRecord.find({
    collegeId: { $in: colleges.map((c) => c._id) }
  })
    .sort({ year: -1 })
    .lean();

  res.json({
    success: true,
    data: { colleges, cutoffs }
  });
});

export const compareColleges = asyncHandler(async (req, res) => {
  const idsParam = (req.query.ids || '').split(',').map((id) => id.trim()).filter(Boolean);
  const colleges = await College.find({ _id: { $in: idsParam } }).lean();
  const cutoffs = await CutoffRecord.find({ collegeId: { $in: idsParam } })
    .sort({ year: -1 })
    .lean();

  res.json({
    success: true,
    data: colleges.map((college) => ({
      ...college,
      recentCutoffs: cutoffs.filter((c) => c.collegeId.toString() === college._id.toString())
    }))
  });
});

export const evaluateAndGuideAdmission = asyncHandler(async (req, res) => {
  const profileInput = req.body;
  const evaluation = await evaluateAdmissionMatches(profileInput);

  let aiGuidance = null;
  let aiWarning = null;
  let aiModelUsed = '';

  try {
    const aiRes = await generateAdmissionGuidance({
      profile: profileInput,
      matchedColleges: evaluation.matches.slice(0, 8),
      model: req.body.model || req.user.preferredAiModel
    });
    aiGuidance = aiRes.data;
    aiModelUsed = aiRes.modelUsed;
  } catch (err) {
    aiWarning = err.message;
  }

  const savedProfile = await AdmissionProfile.create({
    userId: req.user._id,
    ...profileInput,
    aiGuidanceSummary: aiGuidance
  });

  res.status(201).json({
    success: true,
    data: {
      profile: savedProfile,
      evaluation,
      aiGuidance,
      aiModelUsed,
      aiWarning
    }
  });
});

export const getAdmissionHistory = asyncHandler(async (req, res) => {
  const history = await AdmissionProfile.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();
  res.json({ success: true, data: history });
});
