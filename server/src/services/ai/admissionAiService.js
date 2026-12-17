import { z } from 'zod';
import { generateStructuredJson } from './geminiClient.js';
import { PROMPT_TEMPLATES } from './prompts.js';

const admissionGuidanceSchema = z.object({
  overallStrategy: z.string().min(10),
  shortlistAdvice: z.array(z.string()).min(1),
  faqAnswers: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string()
      })
    )
    .default([]),
  cautionNotes: z.array(z.string()).min(1)
});

export async function generateAdmissionGuidance({ profile, matchedColleges, model }) {
  return generateStructuredJson({
    systemInstruction: PROMPT_TEMPLATES.admissionGuidance.system,
    userPrompt: PROMPT_TEMPLATES.admissionGuidance.buildUserPrompt({ profile, matchedColleges }),
    schema: admissionGuidanceSchema,
    model,
    temperature: 0.25
  });
}
