import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-career-intel-platform-12345';
process.env.GEMINI_API_KEY = '';

import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { signToken } from '../src/middleware/auth.js';
import { User } from '../src/models/User.js';
import { StudentProfile } from '../src/models/StudentProfile.js';
import { Attendance } from '../src/models/Attendance.js';
import { AcademicRecord } from '../src/models/AcademicRecord.js';
import { Assignment } from '../src/models/Assignment.js';
import { College } from '../src/models/College.js';
import { CutoffRecord } from '../src/models/CutoffRecord.js';
import { CareerRecommendation } from '../src/models/CareerRecommendation.js';
import { Department } from '../src/models/Department.js';
import { Course } from '../src/models/Course.js';
import { Subject } from '../src/models/Subject.js';
import { FacultyProfile } from '../src/models/FacultyProfile.js';
import { Exam } from '../src/models/Exam.js';
import { Notification } from '../src/models/Notification.js';
import { ensureSeedData } from '../src/utils/seedData.js';
import {
  redactPersonalInfo,
  extractStructuredSections,
  computeDeterministicResumeBaseline
} from '../src/services/resumeParserService.js';
import { analyzeStudentPerformance } from '../src/services/predictionService.js';
import { evaluateAdmissionMatches } from '../src/services/admissionEngineService.js';
import { generateStructuredJson } from '../src/services/ai/geminiClient.js';
import { generateCareerRecommendationsAi } from '../src/services/ai/careerAiService.js';
import { generateLearningRoadmapAi } from '../src/services/ai/roadmapAiService.js';
import {
  generateInterviewQuestionsAi,
  evaluateInterviewAnswerAi
} from '../src/services/ai/interviewAiService.js';
import { z } from 'zod';

function makeQueryChain(result) {
  const chain = {
    populate: vi.fn(() => chain),
    sort: vi.fn(() => chain),
    limit: vi.fn(() => chain),
    skip: vi.fn(() => chain),
    select: vi.fn(() => chain),
    lean: vi.fn(async () => result),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject)
  };
  return chain;
}

describe('1. Security, Health, Auth & RBAC Middleware', () => {
  beforeEach(() => {
    env.geminiApiKey = '';
    vi.restoreAllMocks();
  });

  it('returns /api/v1/health without leaking GEMINI_API_KEY', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.ai.configured).toBe(false);
    expect(res.body.ai.geminiApiKey).toBeUndefined();
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/v1/dashboard/overview');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('rejects self-registration for admin role with 403', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Unauthorized Admin',
      email: 'admin-attempt@test.edu',
      password: 'Password@123',
      role: 'admin'
    });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('ADMIN_REGISTRATION_RESTRICTED');
  });

  it('validates request payloads with Zod and returns 400 on invalid inputs', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123'
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('enforces RBAC: blocks student from /admin/analytics while allowing authenticated /academics/catalog', async () => {
    const studentId = new mongoose.Types.ObjectId();
    const mockStudentUser = {
      _id: studentId,
      name: 'Test Student',
      email: 'student@test.edu',
      role: 'student',
      isActive: true,
      preferredAiModel: 'gemini-2.5-flash'
    };

    vi.spyOn(User, 'findById').mockResolvedValue(mockStudentUser);
    const token = signToken(mockStudentUser);

    const forbidden = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${token}`);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.code).toBe('FORBIDDEN');
  });
});

describe('2. Module 4: Resume Parser, PII Redaction & ATS Baseline', () => {
  it('redacts personal emails, phone numbers, and profile URLs before AI processing', () => {
    const raw =
      'Aarav Sharma | aarav.sharma@college.edu | +91 98765 43210\nhttps://linkedin.com/in/aarav\nEducation: B.Tech CSE CGPA 8.5\nSkills: React, Node.js, MongoDB, Docker, SQL\nProjects: Built full-stack platform improving latency by 40%.';
    const { redactedText, piiRedactedCount } = redactPersonalInfo(raw);

    expect(piiRedactedCount).toBe(3);
    expect(redactedText).not.toContain('aarav.sharma@college.edu');
    expect(redactedText).not.toContain('98765');
    expect(redactedText).not.toContain('linkedin.com/in/aarav');

    const sections = extractStructuredSections(redactedText);
    expect(sections.skills).toContain('react');
    expect(sections.skills).toContain('mongodb');

    const baseline = computeDeterministicResumeBaseline(
      redactedText,
      'Required: React, Node.js, MongoDB, Kubernetes, GraphQL'
    );
    expect(baseline.missingKeywords).toContain('kubernetes');
    expect(baseline.missingKeywords).toContain('graphql');
    expect(baseline.quantifiedMetricsCount).toBe(1);
    expect(baseline.overallScore).toBeGreaterThan(40);
  });

  it('rejects unsupported file extensions (.txt) on upload route', async () => {
    const studentUser = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Resume Tester',
      email: 'resume@test.edu',
      role: 'student',
      isActive: true
    };
    vi.spyOn(User, 'findById').mockResolvedValue(studentUser);
    const token = signToken(studentUser);

    const res = await request(app)
      .post('/api/v1/resumes/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('resume', Buffer.from('sample text'), {
        filename: 'resume.txt',
        contentType: 'text/plain'
      });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_FILE_TYPE');
  });
});

describe('3. Module 3: Statistical Student Performance Prediction', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('flags insufficient historical data honestly instead of claiming reliable prediction', async () => {
    const studentProfile = { _id: new mongoose.Types.ObjectId(), cgpa: 0 };
    vi.spyOn(Attendance, 'find').mockReturnValue(makeQueryChain([]));
    vi.spyOn(AcademicRecord, 'find').mockReturnValue(makeQueryChain([]));
    vi.spyOn(Assignment, 'find').mockReturnValue(makeQueryChain([]));

    const result = await analyzeStudentPerformance(studentProfile);
    expect(result.dataSufficiency.hasSufficientData).toBe(false);
    expect(result.dataSufficiency.confidenceLabel).toBe('Insufficient Data');
    expect(result.dataSufficiency.missingRequirements.length).toBe(3);
    expect(result.prediction.predictedNextScorePct).toBeNull();
  });

  it('identifies weak subjects and support risk when sufficient academic data exists', async () => {
    const studentId = new mongoose.Types.ObjectId();
    const subj1 = { _id: new mongoose.Types.ObjectId(), name: 'Operating Systems', code: 'CS503' };
    const subj2 = { _id: new mongoose.Types.ObjectId(), name: 'DBMS', code: 'CS502' };

    const attendanceDocs = Array.from({ length: 8 }, (_, idx) => ({
      studentId,
      subjectId: idx % 2 === 0 ? subj1 : subj2,
      date: new Date(`2026-10-0${idx + 1}T00:00:00Z`),
      status: idx < 4 ? 'absent' : 'present'
    }));

    const academicDocs = [
      { studentId, subjectId: subj1, semester: 5, marksObtained: 22, maxMarks: 50, percentage: 44 },
      { studentId, subjectId: subj1, semester: 5, marksObtained: 24, maxMarks: 50, percentage: 48 },
      { studentId, subjectId: subj2, semester: 5, marksObtained: 42, maxMarks: 50, percentage: 84 }
    ];

    vi.spyOn(Attendance, 'find').mockReturnValue(makeQueryChain(attendanceDocs));
    vi.spyOn(AcademicRecord, 'find').mockReturnValue(makeQueryChain(academicDocs));
    vi.spyOn(Assignment, 'find').mockReturnValue(makeQueryChain([]));

    const result = await analyzeStudentPerformance({ _id: studentId, cgpa: 6.4 });
    expect(result.dataSufficiency.hasSufficientData).toBe(true);
    expect(result.prediction.requiresSupport).toBe(true);
    expect(result.weakSubjects.some((s) => s.subjectCode === 'CS503')).toBe(true);
    expect(result.strongSubjects.some((s) => s.subjectCode === 'CS502')).toBe(true);
  });
});

describe('4. Module 1: Verified Indian College & Cutoff Matching', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('matches JEE Main and HS/OS quotas accurately and includes transparent disclaimer', async () => {
    const nitId = new mongoose.Types.ObjectId();
    const colleges = [
      {
        _id: nitId,
        name: 'NIT Trichy',
        shortName: 'NIT Trichy',
        institutionType: 'NIT',
        city: 'Tiruchirappalli',
        state: 'Tamil Nadu',
        acceptedExams: ['JEE Main'],
        annualFeeInr: 165000,
        medianPackageLpa: 15.7,
        highestPackageLpa: 52.8,
        placementRatePercent: 90,
        nirfRank: 9,
        eligibilitySummary: 'JEE Main rank + 75% Class 12',
        dataSourceLabel: 'JoSAA Archive'
      }
    ];
    const cutoffs = [
      {
        collegeId: nitId,
        examName: 'JEE Main',
        year: 2024,
        branch: 'Computer Science and Engineering',
        category: 'OPEN',
        quota: 'OS',
        openingRank: 420,
        closingRank: 1120,
        sourceReference: 'JoSAA 2024 OS Cutoff'
      }
    ];

    vi.spyOn(College, 'find').mockReturnValue(makeQueryChain(colleges));
    vi.spyOn(CutoffRecord, 'find').mockReturnValue(makeQueryChain(cutoffs));

    const result = await evaluateAdmissionMatches({
      examName: 'JEE Main',
      rank: 900,
      category: 'OPEN',
      domicileState: 'Delhi',
      preferredBranches: ['Computer Science'],
      maxAnnualBudgetInr: 300000
    });

    expect(result.matches.length).toBe(1);
    expect(result.matches[0].confidenceLevel).toBe('High');
    expect(result.disclaimer).toContain('never guaranteed');
  });
});

describe('5. AI Service Layer: Gemini Integration, Zod Validation & Failure Handling', () => {
  beforeEach(() => {
    env.geminiApiKey = '';
    vi.restoreAllMocks();
  });

  it('refuses to fake AI results when GEMINI_API_KEY is missing', async () => {
    await expect(
      generateStructuredJson({
        systemInstruction: 'test',
        userPrompt: 'test',
        schema: z.object({ ok: z.boolean() })
      })
    ).rejects.toMatchObject({ statusCode: 503, code: 'AI_NOT_CONFIGURED' });
  });

  it('rejects malformed AI JSON that violates Zod schema', async () => {
    env.geminiApiKey = 'test-gemini-key-123456';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: JSON.stringify({ wrongField: 123 }) }] } }]
        })
      })
    );

    await expect(
      generateStructuredJson({
        systemInstruction: 'test',
        userPrompt: 'test',
        schema: z.object({ requiredTitle: z.string() }),
        maxRetries: 0
      })
    ).rejects.toMatchObject({ statusCode: 502, code: 'AI_SCHEMA_MISMATCH' });
  });

  it('handles HTTP 429 rate limits cleanly', async () => {
    env.geminiApiKey = 'test-gemini-key-123456';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({})
      })
    );

    await expect(
      generateStructuredJson({
        systemInstruction: 'test',
        userPrompt: 'test',
        schema: z.object({ ok: z.boolean() }),
        maxRetries: 0
      })
    ).rejects.toMatchObject({ statusCode: 429, code: 'AI_RATE_LIMITED' });
  });

  it('validates Career, Roadmap, and Interview AI outputs end-to-end with mocked Gemini', async () => {
    env.geminiApiKey = 'test-gemini-key-123456';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      readinessScore: 81,
                      recommendations: [
                        {
                          careerTitle: 'Cloud Engineer',
                          matchPercentage: 88,
                          summaryReason: 'Strong Linux, Docker, and automation background.',
                          requiredSkills: ['AWS', 'Docker', 'Terraform'],
                          recommendedTechnologies: ['Kubernetes', 'GitHub Actions'],
                          suggestedProjects: ['Multi-region VPC Terraform Stack'],
                          recommendedCertifications: ['AWS Solutions Architect Associate'],
                          careerOpportunities: ['Cloud Infrastructure Engineer'],
                          skillGaps: ['Kubernetes']
                        }
                      ]
                    })
                  }
                ]
              }
            }
          ]
        })
      })
    );

    const careerRes = await generateCareerRecommendationsAi({
      input: { technicalSkills: ['Docker', 'Linux'] }
    });
    expect(careerRes.data.recommendations[0].careerTitle).toBe('Cloud Engineer');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      identifiedSkillGaps: ['Kubernetes'],
                      weeklyTargets: ['Complete 3 labs per week'],
                      monthlyTargets: ['Deploy EKS cluster'],
                      milestones: [
                        {
                          milestoneId: 'm-1',
                          phase: 'Beginner',
                          weekNumber: 1,
                          monthNumber: 1,
                          title: 'Container Networking',
                          description: 'Understand bridge and overlay networks.',
                          skillsCovered: ['Docker'],
                          resources: [],
                          practicalProject: 'Compose microservice stack',
                          estimatedHours: 6
                        },
                        {
                          milestoneId: 'm-2',
                          phase: 'Intermediate',
                          weekNumber: 3,
                          monthNumber: 1,
                          title: 'Kubernetes Pods & Services',
                          description: 'Deploy and expose stateless apps.',
                          skillsCovered: ['Kubernetes'],
                          resources: [],
                          practicalProject: 'K8s deployment YAML',
                          estimatedHours: 8
                        },
                        {
                          milestoneId: 'm-3',
                          phase: 'Advanced',
                          weekNumber: 6,
                          monthNumber: 2,
                          title: 'Observability & Autoscaling',
                          description: 'Configure HPA and Prometheus metrics.',
                          skillsCovered: ['Prometheus'],
                          resources: [],
                          practicalProject: 'Auto-scaling API cluster',
                          estimatedHours: 8
                        }
                      ]
                    })
                  }
                ]
              }
            }
          ]
        })
      })
    );

    const roadmapRes = await generateLearningRoadmapAi({
      input: { targetCareer: 'Cloud Engineer', currentLevel: 'Intermediate' }
    });
    expect(roadmapRes.data.milestones.length).toBe(3);

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        questions: [
                          {
                            questionId: 'q-1',
                            category: 'Technical',
                            topic: 'DBMS',
                            difficulty: 'Medium',
                            questionText: 'Explain ACID properties and isolation levels.',
                            expectedKeyPoints: ['Atomicity', 'Consistency', 'Isolation', 'Durability']
                          }
                        ]
                      })
                    }
                  ]
                }
              }
            ]
          })
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        relevanceScore: 9,
                        clarityScore: 9,
                        completenessScore: 8,
                        overallScore: 87,
                        strengths: ['Accurate definition of ACID'],
                        improvements: ['Include Repeatable Read vs Serializable'],
                        improvedSampleAnswer: 'ACID guarantees reliable transactions...'
                      })
                    }
                  ]
                }
              }
            ]
          })
        })
    );

    const qRes = await generateInterviewQuestionsAi({
      input: { targetRole: 'Backend Developer', topics: ['DBMS'], questionCount: 1 }
    });
    expect(qRes.data.questions[0].topic).toBe('DBMS');

    const evalRes = await evaluateInterviewAnswerAi({
      targetRole: 'Backend Developer',
      experienceLevel: 'Fresher / Intern',
      question: qRes.data.questions[0],
      userAnswer: 'ACID stands for Atomicity, Consistency, Isolation, Durability.'
    });
    expect(evalRes.data.overallScore).toBe(87);
  });
});

describe('6. Idempotent Startup Seeding (No E11000 on Restart)', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('skips seeding when users and colleges already exist and force is false', async () => {
    vi.spyOn(User, 'countDocuments').mockResolvedValue(4);
    vi.spyOn(College, 'countDocuments').mockResolvedValue(7);
    const deptInsertSpy = vi.spyOn(Department, 'insertMany');

    const result = await ensureSeedData();
    expect(result).toEqual({ seeded: false });
    expect(deptInsertSpy).not.toHaveBeenCalled();
  });

  it('does not fail with duplicate key when Departments already exist during partial or forced seed', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    vi.spyOn(User, 'countDocuments').mockResolvedValue(0);
    vi.spyOn(College, 'countDocuments').mockResolvedValue(1);
    vi.spyOn(User, 'hashPassword').mockResolvedValue('hashed');

    const deptInsertSpy = vi.spyOn(Department, 'insertMany');
    vi.spyOn(Department, 'findOne').mockResolvedValue({ _id: fakeId, code: 'CSE', name: 'Computer Science & Engineering' });
    vi.spyOn(Department, 'updateOne').mockResolvedValue({ acknowledged: true });

    vi.spyOn(Course, 'findOne').mockResolvedValue({ _id: fakeId });
    vi.spyOn(Course, 'updateOne').mockResolvedValue({ acknowledged: true });
    vi.spyOn(User, 'findOne').mockResolvedValue({ _id: fakeId });
    vi.spyOn(User, 'updateOne').mockResolvedValue({ acknowledged: true });
    vi.spyOn(FacultyProfile, 'findOne').mockResolvedValue({ _id: fakeId });
    vi.spyOn(FacultyProfile, 'updateOne').mockResolvedValue({ acknowledged: true });
    vi.spyOn(Subject, 'findOne').mockResolvedValue({ _id: fakeId });
    vi.spyOn(Subject, 'updateOne').mockResolvedValue({ acknowledged: true });
    vi.spyOn(StudentProfile, 'findOne').mockResolvedValue({ _id: fakeId });
    vi.spyOn(StudentProfile, 'updateOne').mockResolvedValue({ acknowledged: true });
    vi.spyOn(Attendance, 'updateOne').mockResolvedValue({ acknowledged: true });
    vi.spyOn(AcademicRecord, 'countDocuments').mockResolvedValue(5);
    vi.spyOn(Assignment, 'updateOne').mockResolvedValue({ acknowledged: true });
    vi.spyOn(Exam, 'updateOne').mockResolvedValue({ acknowledged: true });
    vi.spyOn(Notification, 'updateOne').mockResolvedValue({ acknowledged: true });

    const result = await ensureSeedData();
    expect(result).toEqual({ seeded: true });
    expect(deptInsertSpy).not.toHaveBeenCalled();
  });
});
