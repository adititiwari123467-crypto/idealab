import { useEffect, useState } from 'react';
import { FileSearch, UploadCloud, FileDown, Trash2, ShieldCheck, Sparkles } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { exportResumeAnalysisPdf } from '../../utils/pdfExport.js';
import {
  Card,
  Button,
  Badge,
  AlertBanner,
  SkeletonBlock
} from '../../components/ui/Primitives.jsx';
import { ScoreRadarChart } from '../../components/charts/AnalyticsCharts.jsx';

export default function ResumeAnalyzerPage() {
  const { notify } = useToast();
  const [file, setFile] = useState(null);
  const [targetRole, setTargetRole] = useState('Full Stack Developer');
  const [jobDescription, setJobDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [resumes, setResumes] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [activeAnalysis, setActiveAnalysis] = useState(null);
  const [aiWarning, setAiWarning] = useState('');

  const loadHistory = async () => {
    try {
      const res = await apiRequest('/resumes');
      setResumes(res.data.resumes || []);
      const list = res.data.analyses || [];
      setAnalyses(list);
      if (!activeAnalysis && list[0]) setActiveAnalysis(list[0]);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      notify('Please select a PDF or DOCX resume.', 'error');
      return;
    }
    setUploading(true);
    setAiWarning('');
    try {
      const fd = new FormData();
      fd.append('resume', file);
      fd.append('targetRole', targetRole);
      fd.append('jobDescription', jobDescription);

      const res = await apiRequest('/resumes/upload', {
        method: 'POST',
        body: fd
      });
      setActiveAnalysis(res.data.analysis);
      if (res.data.aiWarning) setAiWarning(res.data.aiWarning);
      notify(res.message, 'success');
      setFile(null);
      loadHistory();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteResume = async (resumeId) => {
    try {
      await apiRequest(`/resumes/${resumeId}`, { method: 'DELETE' });
      notify('Resume deleted securely.', 'success');
      setActiveAnalysis(null);
      loadHistory();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2.5">
            <FileSearch className="w-6 h-6 text-violet-500" /> AI Resume Analyzer
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Upload PDF or DOCX resumes with automatic PII redaction, ATS scoring, JD comparison,
            and AI bullet improvements.
          </p>
        </div>
        {activeAnalysis && (
          <Button variant="secondary" onClick={() => exportResumeAnalysisPdf(activeAnalysis)}>
            <FileDown className="w-4 h-4" /> Download Analysis PDF
          </Button>
        )}
      </div>

      {aiWarning && (
        <AlertBanner type="warning" title="Deterministic Baseline Completed (AI Enrichment Unavailable)">
          {aiWarning}
        </AlertBanner>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-bold mb-4">Upload & Target JD</h2>
          <form onSubmit={handleUpload} className="space-y-4">
            <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-slate-300 dark:border-indigo-500/35 bg-slate-50 dark:bg-[#0B1126] cursor-pointer hover:border-violet-500 transition-colors text-center">
              <UploadCloud className="w-8 h-8 text-violet-500 mb-2" />
              <span className="text-sm font-medium">
                {file ? file.name : 'Choose PDF or DOCX Resume'}
              </span>
              <span className="text-xs text-slate-400 mt-1">Max 5 MB • PII auto-redacted</span>
              <input
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>

            <div>
              <label className="block text-xs font-medium mb-1">Target Job Role</label>
              <input
                type="text"
                required
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Job Description (Optional)</label>
              <textarea
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste target job requirements to highlight missing keywords..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
              />
            </div>

            <Button type="submit" loading={uploading} className="w-full">
              <Sparkles className="w-4 h-4" /> Analyze Resume
            </Button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-start gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              Emails, phone numbers, and personal profile URLs are automatically redacted before AI
              processing.
            </span>
          </div>

          {resumes.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold uppercase text-slate-500 mb-2">Uploaded Resumes</p>
              <div className="space-y-2">
                {resumes.map((r) => (
                  <div
                    key={r._id}
                    className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1126]"
                  >
                    <span className="truncate font-medium">{r.originalFileName}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteResume(r._id)}
                      className="text-rose-500 hover:text-rose-400"
                      title="Delete resume"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <div className="lg:col-span-2 space-y-6">
          {loading ? (
            <SkeletonBlock className="h-80" />
          ) : !activeAnalysis ? (
            <Card className="p-10 text-center text-slate-500">
              Upload your PDF or DOCX resume on the left to inspect ATS compatibility, missing
              keywords, and AI bullet rewrites.
            </Card>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <Card className="p-6 flex flex-col justify-between">
                  <div>
                    <Badge variant={activeAnalysis.analysisStatus === 'ai_enriched' ? 'purple' : 'warning'}>
                      {activeAnalysis.analysisStatus === 'ai_enriched'
                        ? `AI Enriched (${activeAnalysis.aiModelUsed})`
                        : 'Deterministic Baseline'}
                    </Badge>
                    <div className="mt-4 flex items-baseline gap-4">
                      <div>
                        <p className="text-xs text-slate-500">Overall Score</p>
                        <p className="text-4xl font-extrabold text-violet-500">
                          {activeAnalysis.overallScore}
                          <span className="text-base text-slate-400">/100</span>
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">ATS Compatibility</p>
                        <p className="text-3xl font-bold text-blue-500">
                          {activeAnalysis.atsCompatibilityScore}%
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                    {activeAnalysis.jdMatchSummary}
                  </p>
                </Card>

                <Card className="p-4">
                  <ScoreRadarChart breakdown={activeAnalysis.scoreBreakdown} />
                </Card>
              </div>

              <Card className="p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-bold mb-2">Detected Technical Skills</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(activeAnalysis.technicalSkillsDetected || []).map((s) => (
                      <Badge key={s} variant="blue">{s}</Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold mb-2">Missing Keywords & Gaps</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(activeAnalysis.missingKeywords || []).length === 0 ? (
                      <span className="text-xs text-slate-400">No missing JD keywords flagged.</span>
                    ) : (
                      activeAnalysis.missingKeywords.map((k) => (
                        <Badge key={k} variant="warning">{k}</Badge>
                      ))
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <h3 className="text-sm font-bold mb-1.5 text-emerald-500">Strengths</h3>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {(activeAnalysis.strengths || []).map((s, i) => <li key={i}>• {s}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold mb-1.5 text-amber-500">Improvements</h3>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {(activeAnalysis.weaknesses || []).map((w, i) => <li key={i}>• {w}</li>)}
                    </ul>
                  </div>
                </div>

                {(activeAnalysis.improvedBulletSuggestions || []).length > 0 && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                    <h3 className="text-sm font-bold mb-2">AI Project & Experience Bullet Rewrites</h3>
                    <div className="space-y-2.5">
                      {activeAnalysis.improvedBulletSuggestions.map((b, i) => (
                        <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1126] text-xs space-y-1">
                          <p className="text-slate-400">Context: {b.originalContext}</p>
                          <p className="font-semibold text-slate-800 dark:text-slate-100">
                            Suggested: {b.improvedSuggestion}
                          </p>
                          <p className="text-violet-500">{b.rationale}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>

              {analyses.length > 1 && (
                <Card className="p-5">
                  <h3 className="text-sm font-bold mb-2">Previous Resume Analyses</h3>
                  <div className="flex flex-wrap gap-2">
                    {analyses.map((a) => (
                      <button
                        key={a._id}
                        type="button"
                        onClick={() => setActiveAnalysis(a)}
                        className={`px-3 py-1.5 rounded-xl text-xs border ${
                          activeAnalysis._id === a._id
                            ? 'border-violet-500 bg-violet-500/15'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        {a.targetRole} ({a.overallScore}/100)
                      </button>
                    ))}
                  </div>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
