import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-career-intel-platform-12345';
process.env.GEMINI_API_KEY = '';

import app from '../src/app.js';
import { ensureSeedData } from '../src/utils/seedData.js';
import { env } from '../src/config/env.js';
import { redactPersonalInfo, computeDeterministicResumeBaseline } from '../src/services/resumeParserService.js';
import { StudentProfile } from '../src/models/StudentProfile.js';
import { Subject } from '../src/models/Subject.js';
import { User } from '../src/models/User.js';

let mongod;
let studentToken;
let facultyToken;
let adminToken;

function mockGeminiJsonResponse(payload) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [
        {
          content: {
            parts: [{ text: JSON.stringify(payload) }]
          }
        }
      ]
    })
  };
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await ensureSeedData({ force: true });

  const [studentRes, facultyRes, adminRes] = await Promise.all([
    request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'student@careerintel.edu', password: 'Student@123' }),
    request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'faculty@careerintel.edu', password: 'Faculty@123' }),
    request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@careerintel.edu', password: 'Admin@123' })
  ]);

  studentToken = studentRes.body.data.token;
  facultyToken = facultyRes.body.data.token;
  adminToken = adminRes.body.data.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(() => {
  env.geminiApiKey = '';
  vi.restoreAllMocks();
});

describe('1. Health, Authentication & Role-Based Authorization', () => {
  it('returns health status and AI config without exposing API key', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.ai).toBeDefined();
    expect(res.body.ai.geminiApiKey).toBeUndefined();
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/v1/dashboard/overview');
    expect(res.status).toBe(401);
  });

  it('blocks self-registration as admin', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Rogue Admin',
      email: 'rogue@test.edu',
      password: 'Password@123',
      role: 'admin'
    });
    expect(res.status).toBe(403);
  });

  it('allows new student registration, login, and profile update', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'New Student',
      email: 'newstudent@careerintel.edu',
      password: 'Password@123',
      role: 'student',
      semester: 3
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.token).toBeTruthy();

    const token = reg.body.data.token;
    const upd = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        technicalSkills: ['Python', 'SQL'],
        targetRole: 'Data Analyst',
        preferredAiModel: 'gemini-2.5-pro'
      });
    expect(upd.status).toBe(200);
    expect(upd.body.data.profile.targetRole).toBe('Data Analyst');
    expect(upd.body.data.user.preferredAiModel).toBe('gemini-2.5-pro');
  });

  it('enforces RBAC between student, faculty, and admin', async () => {
    const studentAdminAttempt = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentAdminAttempt.status).toBe(403);

    const facultyAdminAttempt = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(facultyAdminAttempt.status).toBe(403);

    const adminAnalytics = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminAnalytics.status).toBe(200);
    expect(adminAnalytics.body.data.admissionDatabaseStats.verifiedColleges).toBeGreaterThanOrEqual(5);
  });
});

describe('2. Smart Student Management & Performance Prediction (Modules 2 & 3)', () => {
  it('returns rich student dashboard overview', async () => {
    const res = await request(app)
      .get('/api/v1/dashboard/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.kpis.cgpa).toBeGreaterThan(8);
    expect(res.body.data.kpis.attendancePct).toBeGreaterThan(80);
  });

  it('allows faculty to mark attendance and record marks, and updates student analysis', async () => {
    const studentUser = await User.findOne({ email: 'student@careerintel.edu' });
    const student = await StudentProfile.findOne({ userId: studentUser._id });
    const subject = await Subject.findOne({ code: 'CS501' });

    const attRes = await request(app)
      .post('/api/v1/academics/attendance')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        studentId: student._id.toString(),
        subjectId: subject._id.toString(),
        date: '2026-11-10',
        status: 'present'
      });
    expect(attRes.status).toBe(201);

    const marksRes = await request(app)
      .post('/api/v1/academics/marks')
      .set('Authorization', `Bearer ${facultyToken}`)
      .send({
        studentId: student._id.toString(),
        subjectId: subject._id.toString(),
        semester: 5,
        assessmentType: 'quiz',
        marksObtained: 18,
        maxMarks: 20
      });
    expect(marksRes.status).toBe(201);
    expect(marksRes.body.data.percentage).toBe(90);
  });

  it('flags insufficient data honestly for a brand-new student in Performance Prediction', async () => {
    const newStudentLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'newstudent@careerintel.edu', password: 'Password@123' });

    const perfRes = await request(app)
      .get('/api/v1/performance/analysis')
      .set('Authorization', `Bearer ${newStudentLogin.body.data.token}`);
    expect(perfRes.status).toBe(200);
    expect(perfRes.body.data.dataSufficiency.hasSufficientData).toBe(false);
    expect(perfRes.body.data.dataSufficiency.missingRequirements.length).toBeGreaterThan(0);
  });

  it('provides statistical prediction and support flag for seeded at-risk student', async () => {
    const priyaUser = await User.findOne({ email: 'priya.student@careerintel.edu' });
    const priyaProfile = await StudentProfile.findOne({ userId: priyaUser._id });

    const perfRes = await request(app)
      .get(`/api/v1/performance/analysis?studentId=${priyaProfile._id.toString()}`)
      .set('Authorization', `Bearer ${facultyToken}`);
    expect(perfRes.status).toBe(200);
    expect(perfRes.body.data.dataSufficiency.hasSufficientData).toBe(true);
    expect(perfRes.body.data.prediction.requiresSupport).toBe(true);
    expect(perfRes.body.data.weakSubjects.length).toBeGreaterThan(0);
  });
});

describe('3. Admission Assistant (Module 1)', () => {
  it('matches verified JEE Main colleges with transparent cutoff sources & no fabrication', async () => {
    const res = await request(app)
      .post('/api/v1/admissions/evaluate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        examName: 'JEE Main',
        rank: 1400,
        percentile: 99.89,
        category: 'OPEN',
        domicileState: 'Delhi',
        preferredBranches: ['Computer Science'],
        maxAnnualBudgetInr: 450000
      });

    expect(res.status).toBe(201);
    expect(res.body.data.evaluation.matches.length).toBeGreaterThan(0);
    expect(res.body.data.evaluation.disclaimer).toContain('never guaranteed');
    // Since GEMINI_API_KEY is empty, aiGuidance must remain null (never faked!)
    expect(res.body.data.aiGuidance).toBeNull();
    expect(res.body.data.aiWarning).toContain('GEMINI_API_KEY');
  });

  it('supports CUET admission evaluation and college comparison', async () => {
    const cuetRes = await request(app)
      .post('/api/v1/admissions/evaluate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        examName: 'CUET',
        score: 740,
        category: 'OPEN',
        domicileState: 'Uttar Pradesh',
        preferredBranches: ['Computer Science'],
        maxAnnualBudgetInr: 100000
      });
    expect(cuetRes.status).toBe(201);
    expect(cuetRes.body.data.evaluation.matches.some((m) => m.shortName.includes('Delhi'))).toBe(true);
  });
});

describe('4. Resume Analyzer & PII Redaction (Module 4)', () => {
  it('redacts personal emails, phones, and profile URLs before analysis', () => {
    const raw =
      'Aarav Sharma\nEmail: aarav.sharma@example.com | Phone: +91 9876543210\nhttps://github.com/aarav\nSkills: React, Node.js, MongoDB, Docker. Built scalable REST APIs improving latency by 35%.';
    const { redactedText, piiRedactedCount } = redactPersonalInfo(raw);
    expect(piiRedactedCount).toBe(3);
    expect(redactedText).not.toContain('aarav.sharma@example.com');
    expect(redactedText).not.toContain('9876543210');

    const baseline = computeDeterministicResumeBaseline(
      redactedText,
      'Looking for React, Node.js, MongoDB, Kubernetes engineer'
    );
    expect(baseline.technicalSkillsDetected).toContain('react');
    expect(baseline.missingKeywords).toContain('kubernetes');
    expect(baseline.overallScore).toBeGreaterThan(30);
  });

  it('rejects unsupported file formats such as .txt', async () => {
    const res = await request(app)
      .post('/api/v1/resumes/upload')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('resume', Buffer.from('plain text resume'), {
        filename: 'resume.txt',
        contentType: 'text/plain'
      });
    expect(res.status).toBe(400);
  });
});

describe('5. AI Service Validation & Modules 5, 6, 7', () => {
  it('returns 503 AI_NOT_CONFIGURED rather than faking AI when GEMINI_API_KEY is missing', async () => {
    const res = await request(app)
      .post('/api/v1/careers/generate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        interests: ['Cloud Native'],
        technicalSkills: ['React', 'Node.js'],
        careerGoals: 'Full Stack Developer'
      });
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('AI_NOT_CONFIGURED');
  });

  it('generates and validates Career Recommendations, Learning Roadmap, and Mock Interview with Gemini', async () => {
    env.geminiApiKey = 'test-valid-gemini-key-placeholder';

    // 1. Career Recommendation
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        mockGeminiJsonResponse({
          readinessScore: 78,
          recommendations: [
            {
              careerTitle: 'Full Stack Developer',
              matchPercentage: 92,
              summaryReason: 'Strong React and Node.js foundation paired with 8.42 CGPA.',
              requiredSkills: ['React', 'Node.js', 'SQL', 'Testing'],
              recommendedTechnologies: ['TypeScript', 'Docker', 'PostgreSQL'],
              suggestedProjects: ['Real-time Collaboration SaaS'],
              recommendedCertifications: ['AWS Certified Developer'],
              careerOpportunities: ['Product SDE-1', 'Full Stack Engineer'],
              skillGaps: ['Docker', 'System Design']
            }
          ]
        })
      )
    );

    const careerRes = await request(app)
      .post('/api/v1/careers/generate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        interests: ['Web Architecture'],
        technicalSkills: ['React', 'Node.js', 'MongoDB'],
        careerGoals: 'Build production SaaS applications'
      });
    expect(careerRes.status).toBe(201);
    expect(careerRes.body.data.recommendations[0].careerTitle).toBe('Full Stack Developer');

    // 2. Learning Roadmap + Milestone Toggle
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        mockGeminiJsonResponse({
          identifiedSkillGaps: ['TypeScript', 'Docker', 'CI/CD'],
          weeklyTargets: ['Complete 2 hands-on labs', 'Solve 5 DSA problems'],
          monthlyTargets: ['Deploy containerized full-stack app'],
          milestones: [
            {
              milestoneId: 'm-1',
              phase: 'Beginner',
              weekNumber: 1,
              monthNumber: 1,
              title: 'TypeScript Fundamentals',
              description: 'Learn static typing, generics, and strict interfaces.',
              skillsCovered: ['TypeScript'],
              resources: [{ title: 'TS Handbook', type: 'Documentation', urlOrPlatform: 'typescriptlang.org' }],
              practicalProject: 'Typed REST API Client',
              estimatedHours: 8
            },
            {
              milestoneId: 'm-2',
              phase: 'Intermediate',
              weekNumber: 3,
              monthNumber: 1,
              title: 'Docker & Containers',
              description: 'Containerize Node.js and React apps with Compose.',
              skillsCovered: ['Docker'],
              resources: [{ title: 'Docker Docs', type: 'Documentation', urlOrPlatform: 'docs.docker.com' }],
              practicalProject: 'Multi-container MERN stack',
              estimatedHours: 10
            },
            {
              milestoneId: 'm-3',
              phase: 'Advanced',
              weekNumber: 6,
              monthNumber: 2,
              title: 'CI/CD & Cloud Deployment',
              description: 'Automate tests and builds with GitHub Actions.',
              skillsCovered: ['CI/CD'],
              resources: [{ title: 'GitHub Actions Docs', type: 'Documentation', urlOrPlatform: 'docs.github.com' }],
              practicalProject: 'Automated zero-downtime pipeline',
              estimatedHours: 8
            }
          ]
        })
      )
    );

    const roadmapRes = await request(app)
      .post('/api/v1/roadmaps/generate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        targetCareer: 'Full Stack Developer',
        currentLevel: 'Intermediate',
        weeklyHoursAvailable: 12
      });
    expect(roadmapRes.status).toBe(201);
    const roadmapId = roadmapRes.body.data.roadmap._id;

    const toggleRes = await request(app)
      .patch(`/api/v1/roadmaps/${roadmapId}/progress`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ milestoneId: 'm-1', completed: true, hoursLoggedDelta: 8 });
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.data.completionPercentage).toBe(33);

    // 3. Interview Session + Answer Evaluation
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(
          mockGeminiJsonResponse({
            questions: [
              {
                questionId: 'q-1',
                category: 'Technical',
                topic: 'DSA',
                difficulty: 'Medium',
                questionText: 'Explain the time complexity trade-offs between a hash map and a balanced BST.',
                expectedKeyPoints: ['O(1) average lookup', 'O(log n) ordered traversal', 'Hash collisions']
              }
            ]
          })
        )
        .mockResolvedValueOnce(
          mockGeminiJsonResponse({
            relevanceScore: 9,
            clarityScore: 8,
            completenessScore: 8,
            overallScore: 84,
            strengths: ['Clearly contrasted average O(1) vs O(log n)'],
            improvements: ['Mention worst-case hash collision complexity O(n)'],
            improvedSampleAnswer:
              'A hash map offers O(1) average lookup and insertion without ordering, whereas a balanced BST guarantees O(log n) worst-case lookup while maintaining sorted order.'
          })
        )
    );

    const interviewStart = await request(app)
      .post('/api/v1/interviews/sessions')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        targetRole: 'Software Developer',
        experienceLevel: 'Fresher / Intern',
        topics: ['DSA', 'OOP'],
        questionCount: 1
      });
    expect(interviewStart.status).toBe(201);
    const sessionId = interviewStart.body.data._id;

    const evalRes = await request(app)
      .post(`/api/v1/interviews/sessions/${sessionId}/answer`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        questionId: 'q-1',
        userAnswer: 'Hash maps give O(1) average lookup while balanced BSTs maintain sorted order in O(log n).'
      });
    expect(evalRes.status).toBe(200);
    expect(evalRes.body.data.averageScore).toBe(84);
    expect(evalRes.body.data.status).toBe('completed');
  });
});
