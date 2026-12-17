import { env } from '../../config/env.js';
import { ApiError } from '../../utils/apiError.js';
import { logger } from '../../utils/logger.js';

const GEMINI_ENDPOINT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export function resolveModel(requestedModel) {
  const candidate = (requestedModel || '').trim();
  if (candidate && env.geminiAllowedModels.includes(candidate)) {
    return candidate;
  }
  return env.geminiDefaultModel;
}

export function getAiConfigurationStatus() {
  return {
    configured: Boolean(env.geminiApiKey && env.geminiApiKey.trim().length > 10),
    defaultModel: env.geminiDefaultModel,
    allowedModels: env.geminiAllowedModels
  };
}

function extractJsonText(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty AI response payload');
  }
  const trimmed = rawText.trim();
  // Strip accidental markdown code fences if present
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calls Google Gemini generateContent REST API with structured JSON output,
 * validates the parsed payload against a Zod schema, and handles rate limits/failures.
 */
export async function generateStructuredJson({
  systemInstruction,
  userPrompt,
  schema,
  model,
  temperature = 0.35,
  maxRetries = 2
}) {
  if (!env.geminiApiKey || !env.geminiApiKey.trim()) {
    throw new ApiError(
      503,
      'Google Gemini API key is not configured on the server. Add GEMINI_API_KEY to your .env file to enable live AI generation.',
      'AI_NOT_CONFIGURED'
    );
  }

  const chosenModel = resolveModel(model);
  const url = `${GEMINI_ENDPOINT_BASE}/${encodeURIComponent(chosenModel)}:generateContent`;

  const requestBody = {
    system_instruction: {
      parts: [{ text: systemInstruction }]
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }]
      }
    ],
    generationConfig: {
      temperature,
      responseMimeType: 'application/json'
    }
  };

  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 35000);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': env.geminiApiKey.trim()
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (response.status === 429) {
        if (attempt < maxRetries) {
          await sleep(1000 * (attempt + 1));
          continue;
        }
        throw new ApiError(
          429,
          'Gemini API rate limit reached. Please wait a moment and try again.',
          'AI_RATE_LIMITED'
        );
      }

      if (response.status === 503 || response.status === 502) {
        if (attempt < maxRetries) {
          await sleep(800 * (attempt + 1));
          continue;
        }
        throw new ApiError(
          503,
          'Gemini AI service is temporarily unavailable. Please try again shortly.',
          'AI_UPSTREAM_UNAVAILABLE'
        );
      }

      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        const msg = errPayload?.error?.message || `Gemini API returned status ${response.status}`;
        logger.error('Gemini API non-OK response', { status: response.status, msg, model: chosenModel });
        throw new ApiError(502, `AI provider error: ${msg}`, 'AI_PROVIDER_ERROR');
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw new ApiError(502, 'AI provider returned an empty response.', 'AI_EMPTY_RESPONSE');
      }

      const jsonText = extractJsonText(rawText);
      const parsed = JSON.parse(jsonText);
      const validated = schema.safeParse(parsed);

      if (!validated.success) {
        logger.warn('Gemini output failed Zod validation', {
          model: chosenModel,
          issues: validated.error.issues
        });
        if (attempt < maxRetries) {
          continue;
        }
        throw new ApiError(
          502,
          'AI output did not match the required structured schema.',
          'AI_SCHEMA_MISMATCH',
          validated.error.issues
        );
      }

      return {
        data: validated.data,
        modelUsed: chosenModel
      };
    } catch (err) {
      clearTimeout(timeoutId);
      if (err instanceof ApiError) {
        if (err.code === 'AI_RATE_LIMITED' || err.code === 'AI_UPSTREAM_UNAVAILABLE') {
          lastError = err;
          if (attempt < maxRetries) continue;
        }
        throw err;
      }
      if (err.name === 'AbortError') {
        lastError = new ApiError(504, 'Gemini AI request timed out.', 'AI_TIMEOUT');
        if (attempt < maxRetries) continue;
        throw lastError;
      }
      lastError = new ApiError(502, `Failed to process AI response: ${err.message}`, 'AI_PARSE_ERROR');
      if (attempt < maxRetries) continue;
    }
  }

  throw lastError || new ApiError(502, 'AI request failed unexpectedly.', 'AI_FAILED');
}
