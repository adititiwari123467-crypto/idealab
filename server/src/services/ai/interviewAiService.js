import { z } from 'zod';
import { generateStructuredJson } from './geminiClient.js';
import { PROMPT_TEMPLATES } from './prompts.js';

const interviewQuestionsSchema = z.object({
  questions: z
    .array(
      z.object({
        questionId: z.string().min(1),
        category: z.enum(['Technical', 'HR', 'Behavioral', 'Coding', 'Resume-Based']),
        topic: z.string().min(1),
        difficulty: z.enum(['Easy', 'Medium', 'Hard']),
        questionText: z.string().min(10),
        expectedKeyPoints: z.array(z.string()).min(1)
      })
    )
    .min(1)
});

const interviewEvaluationSchema = z.object({
  relevanceScore: z.number().min(0).max(10),
  clarityScore: z.number().min(0).max(10),
  completenessScore: z.number().min(0).max(10),
  overallScore: z.number().min(0).max(100),
  strengths: z.array(z.string()).default([]),
  improvements: z.array(z.string()).default([]),
  improvedSampleAnswer: z.string().min(10)
});

export async function generateInterviewQuestionsAi({ input, model }) {
  return generateStructuredJson({
    systemInstruction: PROMPT_TEMPLATES.interviewQuestions.system,
    userPrompt: PROMPT_TEMPLATES.interviewQuestions.buildUserPrompt(input),
    schema: interviewQuestionsSchema,
    model,
    temperature: 0.45
  });
}

export async function evaluateInterviewAnswerAi({
  targetRole,
  experienceLevel,
  question,
  userAnswer,
  model
}) {
  return generateStructuredJson({
    systemInstruction: PROMPT_TEMPLATES.interviewEvaluation.system,
    userPrompt: PROMPT_TEMPLATES.interviewEvaluation.buildUserPrompt({
      targetRole,
      experienceLevel,
      question,
      userAnswer
    }),
    schema: interviewEvaluationSchema,
    model,
    temperature: 0.25
  });
}
