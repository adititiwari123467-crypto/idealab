import { z } from 'zod';
import { generateStructuredJson } from './geminiClient.js';
import { PROMPT_TEMPLATES } from './prompts.js';

const careerRecommendationSchema = z.object({
  readinessScore: z.number().min(0).max(100),
  recommendations: z
    .array(
      z.object({
        careerTitle: z.string().min(2),
        matchPercentage: z.number().min(0).max(100),
        summaryReason: z.string().min(10),
        requiredSkills: z.array(z.string()).default([]),
        recommendedTechnologies: z.array(z.string()).default([]),
        suggestedProjects: z.array(z.string()).default([]),
        recommendedCertifications: z.array(z.string()).default([]),
        careerOpportunities: z.array(z.string()).default([]),
        skillGaps: z.array(z.string()).default([])
      })
    )
    .min(1)
});

export async function generateCareerRecommendationsAi({ input, model }) {
  return generateStructuredJson({
    systemInstruction: PROMPT_TEMPLATES.careerRecommendations.system,
    userPrompt: PROMPT_TEMPLATES.careerRecommendations.buildUserPrompt(input),
    schema: careerRecommendationSchema,
    model,
    temperature: 0.35
  });
}
