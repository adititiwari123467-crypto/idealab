import { useEffect, useState } from 'react';
import { TrendingUp, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  Card,
  StatCard,
  Badge,
  Button,
  AlertBanner,
  SkeletonBlock
} from '../../components/ui/Primitives.jsx';
import { TrendAreaChart, SubjectBarChart } from '../../components/charts/AnalyticsCharts.jsx';

export default function PerformancePredictionPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const isStaff = user?.role === 'faculty' || user?.role === 'admin';

  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [cohort, setCohort] = useState([]);
  const [aiPlan, setAiPlan] = useState(null);
  const [aiModelUsed, setAiModelUsed] = useState('');
  const [loading, setLoading] = useState(true);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [error, setError] = useState('');

  const loadAnalysis = async (studentIdOverride) => {
    setLoading(true);
    setError('');
    setAiPlan(null);
    try {
      let targetId = studentIdOverride || selectedStudentId;
      if (isStaff && students.length === 0) {
        const [stuRes, cohortRes] = await Promise.all([
          apiRequest('/academics/students'),
          apiRequest('/performance/cohort')
        ]);
        const list = stuRes.data.items || [];
        setStudents(list);
        setCohort(cohortRes.data || []);
        if (!targetId && list[0]) {
          targetId = list[0]._id;
          setSelectedStudentId(targetId);
        }
      }

      const qs = isStaff && targetId ? `?studentId=${targetId}` : '';
      const res = await apiRequest(`/performance/analysis${qs}`);
      setAnalysis(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalysis();
  }, []);

  const handleGenerateAiPlan = async () => {
    setGeneratingAi(true);
    try {
      const res = await apiRequest('/performance/improvement-plan', {
        method: 'POST',
        body: isStaff && selectedStudentId ? { studentId: selectedStudentId } : {}
      });
      setAiPlan(res.data.aiPlan);
      setAiModelUsed(res.data.modelUsed);
      notify('AI personalized improvement plan generated.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setGeneratingAi(false);
    }
  };

  if (loading) return <SkeletonBlock className="h-80" />;
  if (error) return <AlertBanner type="error">{error}</AlertBanner>;

  const ds = analysis?.dataSufficiency || {};
  const metrics = analysis?.metrics || {};
  const pred = analysis?.prediction || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2.5">
            <TrendingUp className="w-6 h-6 text-violet-500" /> Student Performance Prediction
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Transparent statistical modeling of attendance, marks, and assignment trends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isStaff && students.length > 0 && (
            <select
              value={selectedStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                loadAnalysis(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1631] text-sm"
            >
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.userId?.name} ({s.enrollmentNumber})
                </option>
              ))}
            </select>
          )}
          <Button onClick={handleGenerateAiPlan} loading={generatingAi}>
            <Sparkles className="w-4 h-4" /> Generate AI Improvement Plan
          </Button>
        </div>
      </div>

      {!ds.hasSufficientData && (
        <AlertBanner type="warning" title="Insufficient Historical Data for High-Confidence Prediction">
          <p>
            Confidence: <strong>{ds.confidenceLabel}</strong>. To improve prediction reliability,
            collect:
          </p>
          <ul className="mt-1 list-disc list-inside text-xs">
            {(ds.missingRequirements || []).map((reqMsg, i) => (
              <li key={i}>{reqMsg}</li>
            ))}
          </ul>
        </AlertBanner>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Predicted Next Score"
          value={pred.predictedNextScorePct !== null ? `${pred.predictedNextScorePct}%` : 'N/A'}
          subtitle={
            pred.confidenceInterval
              ? `Range: ${pred.confidenceInterval.low}% – ${pred.confidenceInterval.high}%`
              : 'Add marks to compute'
          }
          accent="purple"
        />
        <StatCard
          title="Support Status"
          value={pred.riskLevel || 'N/A'}
          subtitle={`Confidence: ${ds.confidenceLabel}`}
          accent={pred.requiresSupport ? 'amber' : 'emerald'}
        />
        <StatCard
          title="Overall Attendance"
          value={metrics.overallAttendancePct !== null ? `${metrics.overallAttendancePct}%` : 'N/A'}
          subtitle={`${ds.attendanceRecordCount || 0} classes logged`}
          accent="blue"
        />
        <StatCard
          title="Assignment Completion"
          value={metrics.assignmentCompletionPct !== null ? `${metrics.assignmentCompletionPct}%` : 'N/A'}
          subtitle={`${metrics.submittedAssignments || 0}/${metrics.totalAssignments || 0} submitted`}
          accent="emerald"
        />
      </div>

      <Card className="p-4 text-xs text-slate-500 dark:text-slate-400">
        <strong>Methodology:</strong> {pred.methodology}
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-bold mb-3">Subject-Wise Marks Average</h2>
          <SubjectBarChart data={analysis?.subjectBreakdown || []} />
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-bold mb-3">Monthly Attendance Trend</h2>
          <TrendAreaChart
            data={analysis?.attendanceTrend || []}
            dataKey="attendancePercentage"
            xKey="month"
            color="#3B82F6"
          />
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-bold mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" /> Subjects Requiring Attention (&lt;60%)
          </h2>
          {(analysis?.weakSubjects || []).length === 0 ? (
            <p className="text-sm text-slate-500">No weak subjects currently flagged.</p>
          ) : (
            <div className="space-y-2.5">
              {analysis.weakSubjects.map((s) => (
                <div
                  key={s.subjectId}
                  className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 flex justify-between items-center"
                >
                  <div>
                    <p className="text-sm font-semibold">{s.subjectName}</p>
                    <p className="text-xs text-slate-500">{s.subjectCode}</p>
                  </div>
                  <Badge variant="warning">{s.averagePercentage}%</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-bold mb-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Strong Subjects (≥80%)
          </h2>
          {(analysis?.strongSubjects || []).length === 0 ? (
            <p className="text-sm text-slate-500">No subjects ≥80% recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {analysis.strongSubjects.map((s) => (
                <div
                  key={s.subjectId}
                  className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex justify-between items-center"
                >
                  <div>
                    <p className="text-sm font-semibold">{s.subjectName}</p>
                    <p className="text-xs text-slate-500">{s.subjectCode}</p>
                  </div>
                  <Badge variant="success">{s.averagePercentage}%</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {aiPlan && (
        <Card className="p-6 border-violet-500/35">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-500" /> AI Personalized Improvement Plan
            </h2>
            <Badge variant="purple">{aiModelUsed}</Badge>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">{aiPlan.executiveSummary}</p>
          <div className="mt-4 grid md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 mb-2">Priority Actions</p>
              <ul className="space-y-1.5 text-sm">
                {aiPlan.priorityActions.map((a, i) => (
                  <li key={i}>• {a}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500 mb-2">Support Recommendation</p>
              <p className="text-sm text-slate-600 dark:text-slate-300">{aiPlan.supportRecommendation}</p>
            </div>
          </div>
        </Card>
      )}

      {isStaff && cohort.length > 0 && (
        <Card className="p-6">
          <h2 className="text-base font-bold mb-4">Cohort Academic Support Monitor</h2>
          <div className="space-y-2.5">
            {cohort.map((c) => (
              <div
                key={c.studentId}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/70 dark:border-slate-800 text-sm"
              >
                <div>
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.enrollmentNumber} • Sem {c.semester}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs">Avg: {c.averageMarksPct ?? 'N/A'}%</span>
                  <span className="text-xs">Att: {c.overallAttendancePct ?? 'N/A'}%</span>
                  <Badge variant={c.requiresSupport ? 'danger' : 'success'}>{c.riskLevel}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
