import { StudentProfile } from '../models/StudentProfile.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';
import { LearningProgress } from '../models/LearningProgress.js';
import { generateLearningRoadmapAi } from '../services/ai/roadmapAiService.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

export const generateRoadmap = asyncHandler(async (req, res) => {
  const studentProfile = await StudentProfile.findOne({ userId: req.user._id }).lean();

  const inputPayload = {
    targetCareer: req.body.targetCareer,
    currentLevel: req.body.currentLevel || 'Beginner',
    weeklyHoursAvailable: req.body.weeklyHoursAvailable || 10,
    learningGoals: req.body.learningGoals || '',
    existingSkills: req.body.existingSkills?.length
      ? req.body.existingSkills
      : studentProfile?.technicalSkills || []
  };

  const { data: aiRoadmap, modelUsed } = await generateLearningRoadmapAi({
    input: inputPayload,
    model: req.body.model || req.user.preferredAiModel
  });

  const roadmap = await LearningRoadmap.create({
    userId: req.user._id,
    targetCareer: inputPayload.targetCareer,
    currentLevel: inputPayload.currentLevel,
    weeklyHoursAvailable: inputPayload.weeklyHoursAvailable,
    learningGoals: inputPayload.learningGoals,
    identifiedSkillGaps: aiRoadmap.identifiedSkillGaps,
    weeklyTargets: aiRoadmap.weeklyTargets,
    monthlyTargets: aiRoadmap.monthlyTargets,
    milestones: aiRoadmap.milestones,
    aiModelUsed: modelUsed
  });

  const progress = await LearningProgress.create({
    userId: req.user._id,
    roadmapId: roadmap._id,
    completedMilestoneIds: [],
    completionPercentage: 0
  });

  res.status(201).json({
    success: true,
    message: 'Personalized learning roadmap generated.',
    data: { roadmap, progress }
  });
});

export const getRoadmapsWithProgress = asyncHandler(async (req, res) => {
  const roadmaps = await LearningRoadmap.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  const progresses = await LearningProgress.find({
    userId: req.user._id,
    roadmapId: { $in: roadmaps.map((r) => r._id) }
  }).lean();

  const progressMap = new Map(progresses.map((p) => [p.roadmapId.toString(), p]));
  const combined = roadmaps.map((r) => ({
    ...r,
    progress: progressMap.get(r._id.toString()) || {
      completedMilestoneIds: [],
      completionPercentage: 0,
      hoursLogged: 0
    }
  }));

  res.json({ success: true, data: combined });
});

export const toggleMilestoneProgress = asyncHandler(async (req, res) => {
  const { roadmapId } = req.params;
  const { milestoneId, completed, hoursLoggedDelta = 0, note } = req.body;

  const roadmap = await LearningRoadmap.findOne({ _id: roadmapId, userId: req.user._id });
  if (!roadmap) throw new ApiError(404, 'Learning roadmap not found.', 'ROADMAP_NOT_FOUND');

  const milestoneExists = roadmap.milestones.some((m) => m.milestoneId === milestoneId);
  if (!milestoneExists) {
    throw new ApiError(400, 'Milestone ID does not exist in this roadmap.', 'INVALID_MILESTONE');
  }

  let progress = await LearningProgress.findOne({ userId: req.user._id, roadmapId });
  if (!progress) {
    progress = new LearningProgress({ userId: req.user._id, roadmapId });
  }

  const completedSet = new Set(progress.completedMilestoneIds);
  if (completed) {
    completedSet.add(milestoneId);
  } else {
    completedSet.delete(milestoneId);
  }

  progress.completedMilestoneIds = Array.from(completedSet);
  progress.completionPercentage =
    roadmap.milestones.length > 0
      ? Math.round((progress.completedMilestoneIds.length / roadmap.milestones.length) * 100)
      : 0;
  if (hoursLoggedDelta > 0) {
    progress.hoursLogged += Number(hoursLoggedDelta);
  }
  if (note !== undefined) {
    progress.notes.set(milestoneId, note);
  }
  progress.lastActivityAt = new Date();

  await progress.save();

  res.json({
    success: true,
    message: 'Learning progress updated.',
    data: progress
  });
});

export const adaptRoadmapToProgress = asyncHandler(async (req, res) => {
  const { roadmapId } = req.params;
  const existing = await LearningRoadmap.findOne({ _id: roadmapId, userId: req.user._id });
  if (!existing) throw new ApiError(404, 'Learning roadmap not found.', 'ROADMAP_NOT_FOUND');

  const progress = await LearningProgress.findOne({ userId: req.user._id, roadmapId });
  const completedIds = new Set(progress?.completedMilestoneIds || []);
  const completedSkills = existing.milestones
    .filter((m) => completedIds.has(m.milestoneId))
    .flatMap((m) => m.skillsCovered);

  const { data: updatedAi, modelUsed } = await generateLearningRoadmapAi({
    input: {
      targetCareer: existing.targetCareer,
      currentLevel:
        (progress?.completionPercentage || 0) >= 60 ? 'Intermediate' : existing.currentLevel,
      weeklyHoursAvailable: req.body.weeklyHoursAvailable || existing.weeklyHoursAvailable,
      learningGoals: `${existing.learningGoals} (Adaptive update: already mastered ${completedSkills.join(', ')})`,
      existingSkills: completedSkills
    },
    model: req.body.model || req.user.preferredAiModel
  });

  existing.identifiedSkillGaps = updatedAi.identifiedSkillGaps;
  existing.weeklyTargets = updatedAi.weeklyTargets;
  existing.monthlyTargets = updatedAi.monthlyTargets;
  existing.milestones = updatedAi.milestones;
  existing.version += 1;
  existing.aiModelUsed = modelUsed;
  await existing.save();

  if (progress) {
    progress.completedMilestoneIds = [];
    progress.completionPercentage = 0;
    await progress.save();
  }

  res.json({
    success: true,
    message: 'Roadmap adapted to your completed progress.',
    data: { roadmap: existing, progress }
  });
});
