import fs from 'fs/promises';
import path from 'path';
import { createRequire } from 'module';
import mammoth from 'mammoth';
import { ApiError } from '../utils/apiError.js';

const require = createRequire(import.meta.url);
// Import internal implementation directly to avoid pdf-parse's index.js test-file side effect
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const TECHNICAL_SKILL_DICTIONARY = [
  'javascript', 'typescript', 'react', 'node.js', 'nodejs', 'express', 'mongodb', 'mongoose',
  'python', 'java', 'c++', 'c#', 'sql', 'postgresql', 'mysql', 'redis', 'docker', 'kubernetes',
  'aws', 'azure', 'gcp', 'git', 'github', 'linux', 'html', 'css', 'tailwind', 'next.js',
  'graphql', 'rest api', 'tensorflow', 'pytorch', 'scikit-learn', 'pandas', 'numpy',
  'machine learning', 'deep learning', 'nlp', 'cybersecurity', 'terraform', 'ci/cd', 'jenkins',
  'dsa', 'data structures', 'algorithms', 'oop', 'dbms', 'operating systems', 'computer networks'
];

const SOFT_SKILL_DICTIONARY = [
  'leadership', 'communication', 'teamwork', 'problem solving', 'collaboration',
  'mentoring', 'agile', 'scrum', 'time management', 'presentation', 'analytical thinking',
  'adaptability', 'ownership'
];

const ACTION_VERBS = [
  'built', 'developed', 'engineered', 'designed', 'implemented', 'optimized', 'reduced',
  'increased', 'automated', 'deployed', 'architected', 'led', 'migrated', 'tested', 'improved'
];

/**
 * Redacts personal contact identifiers (email, phone, street pin, personal URLs)
 * before storing or forwarding text to AI models.
 */
export function redactPersonalInfo(rawText) {
  let count = 0;
  let text = rawText;

  const patterns = [
    { regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, label: '[REDACTED_EMAIL]' },
    { regex: /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?){1,2}\d{4,5}\b/g, label: '[REDACTED_PHONE]' },
    { regex: /https?:\/\/(?:www\.)?(?:linkedin\.com|github\.com)\/[^\s)]+/gi, label: '[REDACTED_PROFILE_URL]' }
  ];

  for (const { regex, label } of patterns) {
    text = text.replace(regex, () => {
      count += 1;
      return label;
    });
  }

  return { redactedText: text.trim(), piiRedactedCount: count };
}

export async function extractResumeTextFromFile(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const buffer = await fs.readFile(filePath);

  if (ext === '.pdf') {
    const parsed = await pdfParse(buffer);
    return parsed.text || '';
  }

  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  }

  throw new ApiError(400, 'Unsupported resume file type.', 'INVALID_FILE_TYPE');
}

export function extractStructuredSections(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const lower = text.toLowerCase();
  const skills = TECHNICAL_SKILL_DICTIONARY.filter((skill) => lower.includes(skill));
  const educationLines = lines
    .filter((l) => /\b(b\.?tech|b\.?e\.?|b\.?sc|m\.?tech|mca|university|college|cgpa|gpa|institute)\b/i.test(l))
    .slice(0, 8);
  const experienceLines = lines
    .filter((l) => /\b(intern|engineer|developer|analyst|experience|worked|company|inc|ltd)\b/i.test(l))
    .slice(0, 12);
  const projectLines = lines
    .filter((l) => /\b(project|built|developed|application|platform|system|model)\b/i.test(l))
    .slice(0, 12);

  return {
    skills,
    educationLines,
    experienceLines,
    projectLines,
    wordCount: text.split(/\s+/).filter(Boolean).length
  };
}

export function computeDeterministicResumeBaseline(redactedText, jobDescription = '') {
  const lower = redactedText.toLowerCase();
  const words = redactedText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const techFound = TECHNICAL_SKILL_DICTIONARY.filter((s) => lower.includes(s));
  const softFound = SOFT_SKILL_DICTIONARY.filter((s) => lower.includes(s));
  const actionVerbMatches = ACTION_VERBS.filter((v) => new RegExp(`\\b${v}\\b`, 'i').test(lower));
  const quantifiedMetrics = (redactedText.match(/\b\d+(?:\.\d+)?%|\b\d+x\b|\b\d+\+\b/gi) || []).length;

  const hasEducation = /\b(education|b\.?tech|b\.?e\.?|degree|university|cgpa|gpa)\b/i.test(redactedText);
  const hasProjects = /\b(projects?|github|deployed|built)\b/i.test(redactedText);
  const hasExperience = /\b(experience|internship|intern|employment|work history)\b/i.test(redactedText);
  const hasSkillsSection = /\b(skills|technologies|tech stack|tools)\b/i.test(redactedText);

  let jdKeywords = [];
  let missingKeywords = [];
  let skillsMatch = Math.min(100, techFound.length * 9 + 25);

  if (jobDescription && jobDescription.trim().length > 10) {
    const jdLower = jobDescription.toLowerCase();
    jdKeywords = TECHNICAL_SKILL_DICTIONARY.filter((s) => jdLower.includes(s));
    if (jdKeywords.length > 0) {
      const matched = jdKeywords.filter((k) => lower.includes(k));
      missingKeywords = jdKeywords.filter((k) => !lower.includes(k));
      skillsMatch = Math.round((matched.length / jdKeywords.length) * 100);
    }
  }

  const atsFormatting =
    (hasEducation ? 25 : 5) +
    (hasProjects ? 25 : 5) +
    (hasSkillsSection ? 25 : 5) +
    (wordCount >= 180 && wordCount <= 950 ? 25 : 12);

  const experienceImpact = Math.min(
    100,
    (hasExperience ? 35 : 15) + actionVerbMatches.length * 7 + quantifiedMetrics * 10
  );
  const projectQuality = Math.min(100, (hasProjects ? 45 : 15) + techFound.length * 5);
  const educationClarity = hasEducation ? 85 : 40;

  const atsCompatibilityScore = Math.round(atsFormatting * 0.45 + skillsMatch * 0.55);
  const overallScore = Math.round(
    skillsMatch * 0.3 +
      experienceImpact * 0.25 +
      atsFormatting * 0.2 +
      projectQuality * 0.15 +
      educationClarity * 0.1
  );

  return {
    wordCount,
    technicalSkillsDetected: techFound,
    softSkillsDetected: softFound,
    missingKeywords,
    actionVerbsCount: actionVerbMatches.length,
    quantifiedMetricsCount: quantifiedMetrics,
    overallScore,
    atsCompatibilityScore,
    scoreBreakdown: {
      skillsMatch,
      experienceImpact,
      atsFormatting,
      projectQuality,
      educationClarity
    }
  };
}
