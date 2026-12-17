import { z } from 'zod';
import { generateStructuredJson } from './geminiClient.js';
import { PROMPT_TEMPLATES } from './prompts.js';

const resumeAnalysisSchema = z.object({
  overallScore: z.number().min(0).max(100),
  atsCompatibilityScore: z.number().min(0).max(100),
  scoreBreakdown: z.object({
    skillsMatch: z.number().min(0).max(100),
    experienceImpact: z.number().min(0).max(100),
    atsFormatting: z.number().min(0).max(100),
    projectQuality: z.number().min(0).max(100),
    educationClarity: z.number().min(0).max(100)
  }),
  technicalSkillsDetected: z.array(z.string()),
  softSkillsDetected: z.array(z.string()),
  missingKeywords: z.array(z.string()),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  improvedBulletSuggestions: z
    .array(
      z.object({
        originalContext: z.string(),
        improvedSuggestion: z.string(),
        rationale: z.string()
      })
    )
    .default([]),
  jdMatchSummary: z.string()
});

export async function generateResumeAiAnalysis({
  redactedText,
  targetRole,
  jobDescription,
  baselineMetrics,
  model
}) {
  return generateStructuredJson({
    systemInstruction: PROMPT_TEMPLATES.resumeAnalysis.system,
    userPrompt: PROMPT_TEMPLATES.resumeAnalysis.buildUserPrompt({
      redactedText,
      targetRole,
      jobDescription,
      baselineMetrics
    }),
    schema: resumeAnalysisSchema,
    model,
    temperature: 0.25
  });
}
