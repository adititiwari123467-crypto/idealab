import { z } from 'zod';
import { generateStructuredJson } from './geminiClient.js';
import { PROMPT_TEMPLATES } from './prompts.js';

const performanceInsightsSchema = z.object({
  executiveSummary: z.string().min(10),
  priorityActions: z.array(z.string()).min(1),
  subjectStrategies: z
    .array(
      z.object({
        subjectName: z.string(),
        focusLevel: z.enum(['High', 'Moderate', 'Maintain']),
        recommendation: z.string()
      })
    )
    .default([]),
  supportRecommendation: z.string().min(5)
});

export async function generatePerformanceInsightsAi({ stats, model }) {
  return generateStructuredJson({
    systemInstruction: PROMPT_TEMPLATES.performanceInsights.system,
    userPrompt: PROMPT_TEMPLATES.performanceInsights.buildUserPrompt(stats),
    schema: performanceInsightsSchema,
    model,
    temperature: 0.3
  });
}
