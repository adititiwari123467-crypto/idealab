import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CalendarCheck,
  FileCheck2,
  Compass,
  Map,
  Clock,
  Sparkles,
  ArrowUpRight,
  Users,
  Building2,
  BookOpen
} from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  Card,
  StatCard,
  Badge,
  SkeletonBlock,
  AlertBanner
} from '../../components/ui/Primitives.jsx';
import { TrendAreaChart, SubjectBarChart } from '../../components/charts/AnalyticsCharts.jsx';

export default function OverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/dashboard/overview')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-28" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonBlock className="h-32" />
          <SkeletonBlock className="h-32" />
          <SkeletonBlock className="h-32" />
          <SkeletonBlock className="h-32" />
        </div>
        <SkeletonBlock className="h-72" />
      </div>
    );
  }

  if (error) {
    return <AlertBanner type="error" title="Failed to load dashboard">{error}</AlertBanner>;
  }

  if (data?.role === 'faculty') {
    const k = data.kpis || {};
    return (
      <div className="space-y-6">
        <Card className="p-6 gradient-primary text-white border-0">
          <p className="text-xs uppercase tracking-wider text-white/80 font-semibold">
            Faculty Command Center
          </p>
          <h1 className="text-2xl font-bold mt-1">Welcome, {user?.name}</h1>
          <p className="text-sm text-white/85 mt-1">
            {data.profile?.designation} • {data.profile?.departmentId?.name || 'Department'}
          </p>
        </Card>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Assigned Students" value={k.assignedStudentsCount} icon={Users} accent="purple" />
          <StatCard title="Subjects Taught" value={k.assignedSubjectsCount} icon={BookOpen} accent="blue" />
          <StatCard title="Active Assignments" value={k.activeAssignmentsCount} icon={Clock} accent="amber" />
          <StatCard title="Total Submissions" value={k.totalSubmissionsReceived} icon={FileCheck2} accent="emerald" />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold">Assigned Students</h2>
              <Link to="/dashboard/student-management" className="text-xs text-violet-500 font-semibold">
                Manage Academics →
              </Link>
            </div>
            <div className="space-y-3">
              {(data.students || []).map((s) => (
                <div
                  key={s._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/70 dark:border-slate-800"
                >
                  <div>
                    <p className="text-sm font-semibold">{s.userId?.name}</p>
                    <p className="text-xs text-slate-500">
                      {s.enrollmentNumber} • Sem {s.semester}
                    </p>
                  </div>
                  <Badge variant="blue">CGPA {s.cgpa}</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold">Recent Assignments</h2>
              <Link to="/dashboard/performance-prediction" className="text-xs text-violet-500 font-semibold">
                Cohort Risk Monitor →
              </Link>
            </div>
            <div className="space-y-3">
              {(data.recentAssignments || []).map((a) => (
                <div
                  key={a._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/70 dark:border-slate-800"
                >
                  <div>
                    <p className="text-sm font-semibold">{a.title}</p>
                    <p className="text-xs text-slate-500">{a.subjectId?.name}</p>
                  </div>
                  <Badge variant="purple">{a.submissions?.length || 0} submissions</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (data?.role === 'admin') {
    const k = data.kpis || {};
    return (
      <div className="space-y-6">
        <Card className="p-6 gradient-primary text-white border-0">
          <p className="text-xs uppercase tracking-wider text-white/80 font-semibold">
            Institutional Administration
          </p>
          <h1 className="text-2xl font-bold mt-1">Welcome, {user?.name}</h1>
          <p className="text-sm text-white/85 mt-1">
            Platform governance, departments, verified admission data, and analytics.
          </p>
        </Card>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Users" value={k.totalUsers} subtitle={`${k.totalStudents} students · ${k.totalFaculty} faculty`} icon={Users} accent="purple" />
          <StatCard title="Departments & Courses" value={`${k.totalDepartments} / ${k.totalCourses}`} subtitle={`${k.totalSubjects} subjects`} icon={Building2} accent="blue" />
          <StatCard title="Verified Colleges" value={k.totalColleges} subtitle="Admission Knowledge Base" icon={Award} accent="emerald" />
          <StatCard title="AI Usage Volume" value={k.totalResumesAnalyzed + k.totalInterviews} subtitle={`${k.totalResumesAnalyzed} resumes · ${k.totalInterviews} interviews`} icon={Sparkles} accent="amber" />
        </div>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold">Students per Department</h2>
            <Link to="/dashboard/student-management" className="text-xs text-violet-500 font-semibold">
              Open Admin Console →
            </Link>
          </div>
          <SubjectBarChart data={data.deptDistribution || []} dataKey="students" xKey="name" color="#7C3AED" />
        </Card>
      </div>
    );
  }

  // Student Dashboard Overview
  const kpis = data?.kpis || {};
  const perf = data?.performanceSummary || {};

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="p-6 gradient-primary text-white border-0 shadow-glow">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-white/80 font-semibold">
              Student Intelligence Overview
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1">
              Welcome back, {user?.name}
            </h1>
            <p className="text-sm text-white/85 mt-1">
              {data?.profile?.enrollmentNumber} • Semester {data?.profile?.semester} •{' '}
              {data?.profile?.departmentId?.name || 'Engineering'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/dashboard/resume-analyzer"
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold backdrop-blur-sm transition-colors"
            >
              Analyze Resume
            </Link>
            <Link
              to="/dashboard/interview-preparation"
              className="px-4 py-2 rounded-xl bg-white text-violet-900 hover:bg-slate-100 text-xs font-semibold transition-colors"
            >
              Start Mock Interview
            </Link>
          </div>
        </div>
      </Card>

      {/* Primary KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Academic CGPA"
          value={kpis.cgpa ? kpis.cgpa.toFixed(2) : 'N/A'}
          subtitle={kpis.averageMarksPct !== null ? `${kpis.averageMarksPct}% assessment avg` : 'No marks yet'}
          icon={Award}
          accent="purple"
        />
        <StatCard
          title="Attendance"
          value={kpis.attendancePct !== null ? `${kpis.attendancePct}%` : 'N/A'}
          subtitle={perf.riskLevel || 'Tracking active'}
          icon={CalendarCheck}
          accent="blue"
        />
        <StatCard
          title="Resume Score"
          value={kpis.resumeScore !== null ? `${kpis.resumeScore}/100` : 'Pending'}
          subtitle={kpis.resumeScore !== null ? 'Latest ATS evaluation' : 'Upload PDF/DOCX'}
          icon={FileCheck2}
          accent="emerald"
        />
        <StatCard
          title="Career Readiness"
          value={`${kpis.careerReadinessScore ?? 0}%`}
          subtitle="Composite AI & skill index"
          icon={Compass}
          accent="amber"
        />
        <StatCard
          title="Learning Progress"
          value={`${kpis.learningProgressPct ?? 0}%`}
          subtitle={data?.aiHighlights?.activeRoadmapTitle || 'No active roadmap'}
          icon={Map}
          accent="purple"
        />
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold">Semester Performance Trend</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Predicted next score:{' '}
                {perf.predictedNextScorePct !== null
                  ? `${perf.predictedNextScorePct}% (${perf.riskLevel})`
                  : 'Insufficient Data'}
              </p>
            </div>
            <Link
              to="/dashboard/performance-prediction"
              className="text-xs font-semibold text-violet-500 hover:underline flex items-center gap-1"
            >
              Details <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <TrendAreaChart data={perf.semesterTrend || []} dataKey="averagePercentage" xKey="label" />
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold">Subject-Wise Average</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Performance across enrolled subjects
              </p>
            </div>
            <Link
              to="/dashboard/student-management"
              className="text-xs font-semibold text-violet-500 hover:underline flex items-center gap-1"
            >
              Marks Ledger <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <SubjectBarChart data={perf.subjectBreakdown || []} />
        </Card>
      </div>

      {/* Bottom Grid: Upcoming Tasks, AI Recommendations, Recent Activity */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-bold mb-4">Upcoming Academic Tasks</h2>
          <div className="space-y-3">
            {(data?.upcomingTasks || []).length === 0 ? (
              <p className="text-sm text-slate-400">No upcoming assignments.</p>
            ) : (
              data.upcomingTasks.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/70 dark:border-slate-800 flex items-start justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold">{t.title}</p>
                    <p className="text-xs text-slate-500">
                      {t.subject} • Due {new Date(t.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={t.submitted ? 'success' : 'warning'}>
                    {t.submitted ? 'Submitted' : 'Pending'}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold">AI Recommendations</h2>
            <Link to="/dashboard/career-recommendations" className="text-xs text-violet-500 font-semibold">
              Explore →
            </Link>
          </div>
          {(data?.aiHighlights?.topCareers || []).length === 0 ? (
            <div className="text-sm text-slate-400 space-y-3">
              <p>No AI career matches generated yet.</p>
              <Link
                to="/dashboard/career-recommendations"
                className="inline-block text-xs font-semibold text-violet-500 hover:underline"
              >
                Run AI Career Engine →
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {data.aiHighlights.topCareers.map((c) => (
                <div
                  key={c.careerTitle}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/70 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{c.careerTitle}</p>
                    <Badge variant="purple">{c.matchPercentage}% match</Badge>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {c.summaryReason}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-bold mb-4">Recent Activities & Alerts</h2>
          <div className="space-y-3">
            {(data?.notifications || []).slice(0, 4).map((n) => (
              <div
                key={n._id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/70 dark:border-slate-800"
              >
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{n.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{n.message}</p>
              </div>
            ))}
            {(data?.recentActivities || []).map((act, idx) => (
              <div key={idx} className="text-xs text-slate-500 flex items-center justify-between pt-1">
                <span>• {act.title}</span>
                <span>{new Date(act.timestamp).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
