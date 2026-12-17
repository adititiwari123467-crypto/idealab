import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  GraduationCap,
  Users,
  TrendingUp,
  FileSearch,
  Compass,
  Map,
  MessageSquareCode,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  ChevronDown,
  Layers,
  BarChart3
} from 'lucide-react';
import { ThemeToggle, Badge, Card } from '../components/ui/Primitives.jsx';

const SEVEN_MODULES = [
  {
    icon: GraduationCap,
    tag: 'Module 01',
    title: 'AI Admission Assistant',
    desc: 'Evaluate JEE Main, JEE Advanced, and CUET ranks or scores against verified JoSAA/CSAB/University cutoff records with transparent confidence tiers and ROI comparisons.'
  },
  {
    icon: Users,
    tag: 'Module 02',
    title: 'Smart Student Management',
    desc: 'Unified attendance tracking, marks ledger, assignments, exam calendar, notifications, and downloadable PDF progress reports with strict role permissions.'
  },
  {
    icon: TrendingUp,
    tag: 'Module 03',
    title: 'Performance Prediction',
    desc: 'Statistical trend modeling across marks, attendance, and assignments that surfaces at-risk subjects early—explicitly flagging insufficient data.'
  },
  {
    icon: FileSearch,
    tag: 'Module 04',
    title: 'AI Resume Analyzer',
    desc: 'Upload PDF or DOCX resumes with automatic PII redaction, explainable ATS scoring, job description keyword gap analysis, and Gemini bullet rewrites.'
  },
  {
    icon: Compass,
    tag: 'Module 05',
    title: 'Career Recommendation Engine',
    desc: 'Matches your skills, interests, and academic background to roles like Full Stack, AI/ML, Cybersecurity, Cloud, DevOps, and UI/UX with skill gaps & projects.'
  },
  {
    icon: Map,
    tag: 'Module 06',
    title: 'Personalized Learning Path',
    desc: 'Generates beginner-to-advanced roadmaps with weekly/monthly targets, curated resources, interactive milestone tracking, and adaptive progression.'
  },
  {
    icon: MessageSquareCode,
    tag: 'Module 07',
    title: 'AI Interview Preparation',
    desc: 'Interactive mock interviews across DSA, Java, Python, C++, DBMS, OS, CN, OOP, Web Dev, HR, and Resume-based questions with AI rubric evaluation.'
  }
];

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Ananya R. (Sample Student)',
    role: 'B.Tech CSE, Semester 6',
    quote:
      'Having attendance, weak-subject alerts, resume ATS feedback, and mock interviews in one workspace saved me from juggling five disconnected tools.'
  },
  {
    name: 'Prof. S. Kulkarni (Sample Faculty)',
    role: 'Associate Professor, CSE',
    quote:
      'The cohort risk monitor helps me spot falling attendance and midterm dips weeks before finals so I can schedule targeted mentoring.'
  },
  {
    name: 'Dr. K. Menon (Sample Administrator)',
    role: 'Dean of Academics',
    quote:
      'Department-level analytics and verified admission cutoff management give our institution clean visibility without compromising student privacy.'
  }
];

const FAQS = [
  {
    q: 'Are admission predictions and cutoffs guaranteed?',
    a: 'No. The Admission Assistant strictly compares your exam rank/percentile/score against verified historical JoSAA, CSAB, and University cutoff records and displays transparent High, Moderate, or Reach confidence tiers. Final cutoffs vary each counselling round.'
  },
  {
    q: 'How is my uploaded resume protected?',
    a: 'Uploaded PDF and DOCX resumes are validated by file type and size, stored per-user, and automatically redacted for emails, phone numbers, and personal profile URLs before AI processing.'
  },
  {
    q: 'Which Google Gemini models are supported?',
    a: 'Administrators and users can choose among configured Gemini models (such as gemini-2.5-flash, gemini-2.5-pro, and gemini-2.0-flash) from Settings. All API keys remain strictly on the backend.'
  },
  {
    q: 'What happens if the AI service is unconfigured or unavailable?',
    a: 'The platform never fakes hardcoded responses as AI results. Deterministic modules (Academic Management, Statistical Prediction, Verified Cutoff Matching, and ATS Baseline Parsing) continue operating, while AI-only actions transparently prompt for configuration.'
  }
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070B19] text-slate-900 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-indigo-500/15 bg-white/80 dark:bg-[#070B19]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center text-white shadow-glow">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="font-bold text-base tracking-tight">Career Intelligence Platform</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-600 dark:text-slate-300">
            <a href="#modules" className="hover:text-violet-500 transition-colors">
              7 AI Modules
            </a>
            <a href="#how-it-works" className="hover:text-violet-500 transition-colors">
              How It Works
            </a>
            <a href="#benefits" className="hover:text-violet-500 transition-colors">
              Benefits
            </a>
            <a href="#faq" className="hover:text-violet-500 transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/login"
              className="text-sm font-medium px-3.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="text-sm font-semibold px-4 py-2 rounded-xl gradient-primary text-white shadow-glow hover:opacity-95"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-24 px-4 sm:px-6">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-violet-600/20 blur-[120px]" />
          <div className="absolute top-32 right-10 w-[360px] h-[300px] rounded-full bg-blue-500/15 blur-[110px]" />
        </div>

        <div className="relative max-w-5xl mx-auto text-center">
          <Badge variant="purple" className="mb-6 px-3.5 py-1">
            <Sparkles className="w-3.5 h-3.5" /> Unified Academic & Career Intelligence OS
          </Badge>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08] text-slate-900 dark:text-white">
            From Campus Academics to{' '}
            <span className="bg-gradient-to-r from-[#7C3AED] via-[#60A5FA] to-[#3B82F6] bg-clip-text text-transparent">
              Placement Mastery
            </span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto leading-relaxed">
            An end-to-end MERN & Google Gemini platform connecting admissions counselling, smart
            student management, statistical performance prediction, ATS resume intelligence, career
            discovery, adaptive roadmaps, and mock interviews.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl gradient-primary text-white font-semibold shadow-glow hover:opacity-95 transition-all"
            >
              Launch Student Workspace <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white dark:bg-[#0F1631] border border-slate-200 dark:border-indigo-500/30 font-semibold hover:border-violet-500/60 transition-all"
            >
              Explore Demo Roles
            </Link>
          </div>

          <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto text-left">
            {[
              { label: 'Core AI Modules', val: '7 Integrated' },
              { label: 'Role Dashboards', val: 'Student · Faculty · Admin' },
              { label: 'Exams Supported', val: 'JEE Main · Adv · CUET' },
              { label: 'AI Engine', val: 'Google Gemini JSON' }
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl p-4 bg-white/80 dark:bg-[#0F1631]/80 border border-slate-200/80 dark:border-indigo-500/20"
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{item.val}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Introduction & 7 Core AI Modules */}
      <section id="modules" className="py-20 px-4 sm:px-6 border-t border-slate-200/70 dark:border-indigo-500/15">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12">
            <Badge variant="blue">Platform Architecture</Badge>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight">
              Seven Purpose-Built Intelligence Modules
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Every module shares a unified MongoDB schema so your academic history, skills, and
              resume continuously inform your career recommendations and interview readiness.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SEVEN_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Card
                  key={mod.tag}
                  className="p-6 hover:-translate-y-0.5 hover:border-violet-500/45 transition-all"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {mod.tag}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{mod.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {mod.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 bg-slate-100/70 dark:bg-[#0B1126]/60">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="purple">How It Works</Badge>
            <h2 className="mt-3 text-3xl font-bold">From Enrollment to Offer Letter in 4 Steps</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Connect Academic Profile',
                desc: 'Track attendance, semester marks, assignments, and exam schedules with faculty verification.'
              },
              {
                step: '02',
                title: 'Predict & Benchmark',
                desc: 'Run statistical performance forecasts and verified JEE/CUET admission cutoff checks.'
              },
              {
                step: '03',
                title: 'Analyze Resume & Careers',
                desc: 'Upload PDF/DOCX resumes for PII-safe ATS scoring and AI role matching.'
              },
              {
                step: '04',
                title: 'Execute Roadmap & Interviews',
                desc: 'Follow weekly learning milestones and practice AI-evaluated technical & HR mock interviews.'
              }
            ].map((item) => (
              <Card key={item.step} className="p-6">
                <span className="text-xs font-mono font-bold text-violet-500">STEP {item.step}</span>
                <h3 className="mt-2 text-base font-bold">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits by Role */}
      <section id="benefits" className="py-20 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-3 gap-6">
          {[
            {
              icon: Compass,
              role: 'For Students',
              points: [
                'Centralized GPA, attendance & upcoming task radar',
                'PII-redacted PDF/DOCX ATS resume analysis & JD match',
                'Verified Indian college cutoff explorer (JEE & CUET)',
                'Interactive learning milestones & mock interview feedback'
              ]
            },
            {
              icon: Layers,
              role: 'For Faculty',
              points: [
                'Mark subject attendance & record exam assessments',
                'Create assignments and grade student submissions',
                'Early at-risk student flags from statistical prediction',
                'Downloadable student progress reports'
              ]
            },
            {
              icon: BarChart3,
              role: 'For Administrators',
              points: [
                'Manage departments, courses, subjects & role permissions',
                'Institutional analytics across cohorts and semesters',
                'Curate verified college & cutoff reference records',
                'Centralized security, rate limiting & audit-ready architecture'
              ]
            }
          ].map((b) => {
            const Icon = b.icon;
            return (
              <Card key={b.role} className="p-7">
                <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold mb-4">{b.role}</h3>
                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {b.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="py-16 px-4 sm:px-6 bg-slate-100/70 dark:bg-[#0B1126]/60">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <div>
              <Badge variant="warning">Sample Testimonials (Illustrative Personas)</Badge>
              <h2 className="mt-2 text-2xl font-bold">Designed for Real Campus Workflows</h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Clearly labeled illustrative sample feedback
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <Card key={t.name} className="p-6">
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  “{t.quote}”
                </p>
                <div className="mt-5 pt-4 border-t border-slate-200/70 dark:border-slate-800">
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.role}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-10">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => (
              <Card key={item.q} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      openFaq === idx ? 'rotate-180 text-violet-500' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-6 pb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto rounded-3xl p-8 sm:p-12 gradient-primary text-white text-center shadow-glow">
          <h2 className="text-2xl sm:text-4xl font-bold">
            Ready to Unify Academic Tracking & AI Career Guidance?
          </h2>
          <p className="mt-3 text-white/85 max-w-2xl mx-auto">
            Sign in with a seeded Student, Faculty, or Administrator workspace or create your own
            account in seconds.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="px-6 py-3 rounded-xl bg-white text-violet-900 font-semibold hover:bg-slate-100 transition-colors"
            >
              Create Free Account
            </Link>
            <Link
              to="/login"
              className="px-6 py-3 rounded-xl bg-white/15 border border-white/30 text-white font-semibold hover:bg-white/25 transition-colors"
            >
              Sign In Now
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
