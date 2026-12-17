import { z } from 'zod';
import { generateStructuredJson } from './geminiClient.js';
import { PROMPT_TEMPLATES } from './prompts.js';

const roadmapSchema = z.object({
  identifiedSkillGaps: z.array(z.string()).default([]),
  weeklyTargets: z.array(z.string()).min(1),
  monthlyTargets: z.array(z.string()).min(1),
  milestones: z
    .array(
      z.object({
        milestoneId: z.string().min(1),
        phase: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Interview & Portfolio']),
        weekNumber: z.number().int().min(1),
        monthNumber: z.number().int().min(1),
        title: z.string().min(3),
        description: z.string().min(5),
        skillsCovered: z.array(z.string()).default([]),
        resources: z
          .array(
            z.object({
              title: z.string(),
              type: z.string().default('Course'),
              urlOrPlatform: z.string()
            })
          )
          .default([]),
        practicalProject: z.string().default(''),
        estimatedHours: z.number().min(1).default(6)
      })
    )
    .min(3)
});

export async function generateLearningRoadmapAi({ input, model }) {
  return generateStructuredJson({
    systemInstruction: PROMPT_TEMPLATES.learningRoadmap.system,
    userPrompt: PROMPT_TEMPLATES.learningRoadmap.buildUserPrompt(input),
    schema: roadmapSchema,
    model,
    temperature: 0.35
  });
}
