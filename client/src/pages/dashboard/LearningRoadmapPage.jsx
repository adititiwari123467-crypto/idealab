import { useEffect, useState } from 'react';
import { Map, Sparkles, CheckCircle2, Circle, RefreshCw, BookOpen } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  Card,
  Button,
  Badge,
  TagInput,
  AlertBanner,
  SkeletonBlock
} from '../../components/ui/Primitives.jsx';

export default function LearningRoadmapPage() {
  const { profile } = useAuth();
  const { notify } = useToast();

  const [form, setForm] = useState({
    targetCareer: profile?.targetRole || 'Full Stack Developer',
    currentLevel: 'Beginner',
    weeklyHoursAvailable: 12,
    learningGoals: 'Build production-grade projects and prepare for campus SDE interviews.',
    existingSkills: profile?.technicalSkills || ['JavaScript', 'HTML', 'CSS']
  });

  const [roadmaps, setRoadmaps] = useState([]);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [adapting, setAdapting] = useState(false);
  const [error, setError] = useState('');

  const loadRoadmaps = async () => {
    try {
      const res = await apiRequest('/roadmaps');
      const list = res.data || [];
      setRoadmaps(list);
      if (list[0]) setActive(list[0]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoadmaps();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    setError('');
    try {
      const res = await apiRequest('/roadmaps/generate', { method: 'POST', body: form });
      const created = { ...res.data.roadmap, progress: res.data.progress };
      setRoadmaps((prev) => [created, ...prev]);
      setActive(created);
      notify('Learning roadmap created!', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleMilestone = async (milestone) => {
    if (!active) return;
    const completedSet = new Set(active.progress?.completedMilestoneIds || []);
    const willComplete = !completedSet.has(milestone.milestoneId);
    try {
      const res = await apiRequest(`/roadmaps/${active._id}/progress`, {
        method: 'PATCH',
        body: {
          milestoneId: milestone.milestoneId,
          completed: willComplete,
          hoursLoggedDelta: willComplete ? milestone.estimatedHours || 4 : 0
        }
      });
      const updated = { ...active, progress: res.data };
      setActive(updated);
      setRoadmaps((prev) => prev.map((r) => (r._id === active._id ? updated : r)));
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleAdapt = async () => {
    if (!active) return;
    setAdapting(true);
    try {
      const res = await apiRequest(`/roadmaps/${active._id}/adapt`, {
        method: 'POST',
        body: { weeklyHoursAvailable: form.weeklyHoursAvailable }
      });
      const updated = { ...res.data.roadmap, progress: res.data.progress };
      setActive(updated);
      setRoadmaps((prev) => prev.map((r) => (r._id === active._id ? updated : r)));
      notify('Roadmap adapted to your completed milestones!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAdapting(false);
    }
  };

  const completedIds = new Set(active?.progress?.completedMilestoneIds || []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2.5">
          <Map className="w-6 h-6 text-violet-500" /> Personalized Learning Path Generator
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Beginner-to-advanced roadmaps with skill-gap detection, weekly targets, and interactive
          progress tracking.
        </p>
      </div>

      {error && <AlertBanner type="error" title="Learning Roadmap">{error}</AlertBanner>}

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-bold mb-4">Configure Target Path</h2>
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Target Career</label>
              <input
                type="text"
                required
                value={form.targetCareer}
                onChange={(e) => setForm({ ...form, targetCareer: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Current Level</label>
                <select
                  value={form.currentLevel}
                  onChange={(e) => setForm({ ...form, currentLevel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Hours / Week</label>
                <input
                  type="number"
                  min={1}
                  max={80}
                  value={form.weeklyHoursAvailable}
                  onChange={(e) => setForm({ ...form, weeklyHoursAvailable: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                />
              </div>
            </div>

            <TagInput
              label="Current Skills"
              tags={form.existingSkills}
              onChange={(existingSkills) => setForm({ ...form, existingSkills })}
            />

            <div>
              <label className="block text-xs font-medium mb-1">Learning Goals</label>
              <textarea
                rows={3}
                value={form.learningGoals}
                onChange={(e) => setForm({ ...form, learningGoals: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
              />
            </div>

            <Button type="submit" loading={generating} className="w-full">
              <Sparkles className="w-4 h-4" /> Generate Roadmap
            </Button>
          </form>

          {roadmaps.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold uppercase text-slate-500">Saved Roadmaps</p>
              {roadmaps.map((r) => (
                <button
                  key={r._id}
                  type="button"
                  onClick={() => setActive(r)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs border flex justify-between items-center ${
                    active?._id === r._id
                      ? 'border-violet-500 bg-violet-500/15'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <span className="font-semibold truncate">{r.targetCareer}</span>
                  <Badge variant="purple">{r.progress?.completionPercentage || 0}%</Badge>
                </button>
              ))}
            </div>
          )}
        </Card>

        <div className="lg:col-span-2 space-y-5">
          {loading ? (
            <SkeletonBlock className="h-80" />
          ) : !active ? (
            <Card className="p-10 text-center text-slate-500">
              Generate your first AI learning roadmap to unlock weekly targets and interactive
              milestone tracking.
            </Card>
          ) : (
            <>
              <Card className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold">{active.targetCareer}</h2>
                      <Badge variant="purple">v{active.version}</Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Level: {active.currentLevel} • {active.weeklyHoursAvailable} hrs/week •{' '}
                      {active.progress?.hoursLogged || 0} hrs logged
                    </p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={handleAdapt} loading={adapting}>
                    <RefreshCw className="w-3.5 h-3.5" /> Adapt to Progress
                  </Button>
                </div>

                {/* Progress Bar */}
                <div className="mt-4">
                  <div className="flex justify-between text-xs font-medium mb-1.5">
                    <span>Milestone Completion</span>
                    <span>{active.progress?.completionPercentage || 0}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full gradient-primary transition-all duration-500"
                      style={{ width: `${active.progress?.completionPercentage || 0}%` }}
                    />
                  </div>
                </div>

                <div className="mt-5 grid sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-semibold uppercase text-slate-500 mb-1.5">Weekly Targets</p>
                    <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                      {(active.weeklyTargets || []).map((w, i) => <li key={i}>• {w}</li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold uppercase text-slate-500 mb-1.5">Monthly Outcomes</p>
                    <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                      {(active.monthlyTargets || []).map((m, i) => <li key={i}>• {m}</li>)}
                    </ul>
                  </div>
                </div>
              </Card>

              <div className="space-y-3">
                {active.milestones.map((m) => {
                  const done = completedIds.has(m.milestoneId);
                  return (
                    <Card
                      key={m.milestoneId}
                      className={`p-5 transition-all ${
                        done ? 'border-emerald-500/40 bg-emerald-500/5' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleMilestone(m)}
                          className="mt-0.5 text-violet-500 hover:scale-110 transition-transform"
                          aria-label={`Toggle ${m.title}`}
                        >
                          {done ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-400" />
                          )}
                        </button>
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className={`text-sm font-bold ${done ? 'line-through opacity-75' : ''}`}>
                              {m.title}
                            </h3>
                            <div className="flex items-center gap-2">
                              <Badge variant="blue">{m.phase}</Badge>
                              <span className="text-xs text-slate-400">
                                Week {m.weekNumber} • {m.estimatedHours}h
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">
                            {m.description}
                          </p>
                          {m.practicalProject && (
                            <p className="text-xs text-violet-500 font-medium mt-2">
                              Hands-on Project: {m.practicalProject}
                            </p>
                          )}
                          {(m.resources || []).length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              {m.resources.map((res, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#0B1126] text-[11px] text-slate-600 dark:text-slate-300"
                                >
                                  <BookOpen className="w-3 h-3 text-blue-500" />
                                  {res.title} ({res.urlOrPlatform})
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
