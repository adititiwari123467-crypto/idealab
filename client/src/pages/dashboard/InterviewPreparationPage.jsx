import { useEffect, useState } from 'react';
import { MessageSquareCode, Sparkles, Send, Award } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  Card,
  Button,
  Badge,
  AlertBanner,
  SkeletonBlock
} from '../../components/ui/Primitives.jsx';

const AVAILABLE_TOPICS = [
  'DSA',
  'Java',
  'Python',
  'C++',
  'DBMS',
  'OS',
  'CN',
  'OOP',
  'Web Development',
  'Behavioral / HR'
];

export default function InterviewPreparationPage() {
  const { notify } = useToast();

  const [config, setConfig] = useState({
    targetRole: 'Software Developer',
    experienceLevel: 'Fresher / Intern',
    topics: ['DSA', 'OOP', 'DBMS', 'Web Development'],
    interviewType: 'Mixed',
    questionCount: 4,
    resumeId: ''
  });

  const [resumes, setResumes] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [evaluatingId, setEvaluatingId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiRequest('/interviews/sessions'), apiRequest('/resumes')])
      .then(([sessRes, resRes]) => {
        const list = sessRes.data || [];
        setSessions(list);
        if (list[0]) setActiveSession(list[0]);
        setResumes(resRes.data.resumes || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const toggleTopic = (topic) => {
    setConfig((prev) => ({
      ...prev,
      topics: prev.topics.includes(topic)
        ? prev.topics.length > 1
          ? prev.topics.filter((t) => t !== topic)
          : prev.topics
        : [...prev.topics, topic]
    }));
  };

  const handleStartSession = async (e) => {
    e.preventDefault();
    setStarting(true);
    setError('');
    try {
      const payload = {
        ...config,
        resumeId: config.resumeId || undefined
      };
      const res = await apiRequest('/interviews/sessions', {
        method: 'POST',
        body: payload
      });
      setActiveSession(res.data);
      setSessions((prev) => [res.data, ...prev]);
      notify('Mock interview session started!', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitAnswer = async (questionId) => {
    const userAnswer = (answers[questionId] || '').trim();
    if (userAnswer.length < 5) {
      notify('Please write a substantive answer (at least 5 characters).', 'error');
      return;
    }
    setEvaluatingId(questionId);
    try {
      const res = await apiRequest(`/interviews/sessions/${activeSession._id}/answer`, {
        method: 'POST',
        body: { questionId, userAnswer }
      });

      const updatedSession = {
        ...activeSession,
        averageScore: res.data.averageScore,
        readinessLabel: res.data.readinessLabel,
        status: res.data.status,
        questions: activeSession.questions.map((q) =>
          q.questionId === questionId ? res.data.question : q
        )
      };
      setActiveSession(updatedSession);
      setSessions((prev) => prev.map((s) => (s._id === updatedSession._id ? updatedSession : s)));
      notify('Answer evaluated!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setEvaluatingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2.5">
          <MessageSquareCode className="w-6 h-6 text-violet-500" /> AI Interview Preparation Assistant
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Interactive technical, HR, coding, and resume-based mock interviews with rubric scoring
          and improved answer coaching.
        </p>
      </div>

      {error && <AlertBanner type="error" title="AI Interview Assistant">{error}</AlertBanner>}

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-bold mb-4">Configure Mock Interview</h2>
          <form onSubmit={handleStartSession} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Target Role</label>
              <input
                type="text"
                required
                value={config.targetRole}
                onChange={(e) => setConfig({ ...config, targetRole: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Experience</label>
                <select
                  value={config.experienceLevel}
                  onChange={(e) => setConfig({ ...config, experienceLevel: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-xs"
                >
                  <option value="Fresher / Intern">Fresher / Intern</option>
                  <option value="Junior (0-2 yrs)">Junior (0-2 yrs)</option>
                  <option value="Mid-Level (2-5 yrs)">Mid-Level (2-5 yrs)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Interview Type</label>
                <select
                  value={config.interviewType}
                  onChange={(e) => setConfig({ ...config, interviewType: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-xs"
                >
                  {['Mixed', 'Technical', 'Coding', 'HR', 'Behavioral', 'Resume-Based'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">Topics</label>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_TOPICS.map((t) => {
                  const selected = config.topics.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleTopic(t)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        selected
                          ? 'bg-violet-500/20 border-violet-500 text-violet-600 dark:text-violet-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            {resumes.length > 0 && (
              <div>
                <label className="block text-xs font-medium mb-1">
                  Include Resume Context (Optional)
                </label>
                <select
                  value={config.resumeId}
                  onChange={(e) => setConfig({ ...config, resumeId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-xs"
                >
                  <option value="">None</option>
                  {resumes.map((r) => (
                    <option key={r._id} value={r._id}>{r.originalFileName}</option>
                  ))}
                </select>
              </div>
            )}

            <Button type="submit" loading={starting} className="w-full">
              <Sparkles className="w-4 h-4" /> Start Mock Interview
            </Button>
          </form>

          {sessions.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold uppercase text-slate-500">Past Sessions</p>
              {sessions.map((s) => (
                <button
                  key={s._id}
                  type="button"
                  onClick={() => setActiveSession(s)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs border flex justify-between items-center ${
                    activeSession?._id === s._id
                      ? 'border-violet-500 bg-violet-500/15'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <span className="font-semibold truncate">{s.targetRole}</span>
                  <Badge variant="purple">{s.averageScore || 0}%</Badge>
                </button>
              ))}
            </div>
          )}
        </Card>

        <div className="lg:col-span-2 space-y-5">
          {loading ? (
            <SkeletonBlock className="h-80" />
          ) : !activeSession ? (
            <Card className="p-10 text-center text-slate-500">
              Start a mock interview session on the left to practice technical, coding, HR, and
              resume-based questions with AI evaluation.
            </Card>
          ) : (
            <>
              <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{activeSession.targetRole}</h2>
                  <p className="text-xs text-slate-500">
                    {activeSession.experienceLevel} • {activeSession.interviewType}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Readiness</p>
                    <p className="text-sm font-bold flex items-center gap-1">
                      <Award className="w-4 h-4 text-violet-500" />
                      {activeSession.averageScore}/100 ({activeSession.readinessLabel})
                    </p>
                  </div>
                </div>
              </Card>

              <div className="space-y-4">
                {activeSession.questions.map((q, idx) => (
                  <Card key={q.questionId} className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono text-violet-500 font-bold">
                        QUESTION {idx + 1}
                      </span>
                      <div className="flex gap-1.5">
                        <Badge variant="blue">{q.category}</Badge>
                        <Badge variant="purple">{q.topic}</Badge>
                        <Badge variant="default">{q.difficulty}</Badge>
                      </div>
                    </div>

                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {q.questionText}
                    </p>

                    {!q.evaluation?.overallScore ? (
                      <div className="space-y-2.5 pt-2">
                        <textarea
                          rows={4}
                          placeholder="Type your structured answer here (concept, trade-offs, complexity/STAR example)..."
                          value={answers[q.questionId] || ''}
                          onChange={(e) =>
                            setAnswers({ ...answers, [q.questionId]: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                        />
                        <Button
                          size="sm"
                          onClick={() => handleSubmitAnswer(q.questionId)}
                          loading={evaluatingId === q.questionId}
                        >
                          <Send className="w-3.5 h-3.5" /> Submit for AI Evaluation
                        </Button>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1126]">
                          <p className="font-semibold text-slate-400 mb-1">Your Answer:</p>
                          <p className="text-slate-700 dark:text-slate-200">{q.userAnswer}</p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Badge variant="purple">Overall: {q.evaluation.overallScore}/100</Badge>
                          <Badge variant="blue">Relevance: {q.evaluation.relevanceScore}/10</Badge>
                          <Badge variant="blue">Clarity: {q.evaluation.clarityScore}/10</Badge>
                          <Badge variant="blue">Completeness: {q.evaluation.completenessScore}/10</Badge>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <p className="font-semibold text-emerald-500 mb-1">Strengths</p>
                            <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                              {q.evaluation.strengths.map((s, i) => <li key={i}>• {s}</li>)}
                            </ul>
                          </div>
                          <div>
                            <p className="font-semibold text-amber-500 mb-1">Improvements</p>
                            <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                              {q.evaluation.improvements.map((im, i) => <li key={i}>• {im}</li>)}
                            </ul>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/25">
                          <p className="font-semibold text-violet-500 mb-1">
                            Suggested Improved Answer
                          </p>
                          <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                            {q.evaluation.improvedSampleAnswer}
                          </p>
                        </div>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
