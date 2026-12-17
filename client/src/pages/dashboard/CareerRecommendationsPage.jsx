import { useEffect, useState } from 'react';
import { Compass, Sparkles, Briefcase, Award, FolderGit2 } from 'lucide-react';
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

export default function CareerRecommendationsPage() {
  const { profile } = useAuth();
  const { notify } = useToast();

  const [form, setForm] = useState({
    technicalSkills: profile?.technicalSkills || ['JavaScript', 'React', 'Node.js', 'SQL'],
    interests: profile?.interests || ['Full Stack Engineering', 'Cloud Systems'],
    preferredDomains: profile?.preferredDomains || ['Web Development', 'AI Systems'],
    strengths: ['Problem Solving', 'Fast Learner'],
    weaknesses: ['System Design Depth'],
    careerGoals: profile?.careerGoals || 'Build scalable full-stack and AI-integrated products.',
    academicCgpa: profile?.cgpa || 8.0
  });

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [history, setHistory] = useState([]);
  const [activeRecord, setActiveRecord] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/careers')
      .then((res) => {
        const list = res.data || [];
        setHistory(list);
        if (list[0]) setActiveRecord(list[0]);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    setError('');
    try {
      const res = await apiRequest('/careers/generate', {
        method: 'POST',
        body: form
      });
      setActiveRecord(res.data);
      setHistory((prev) => [res.data, ...prev]);
      notify('AI career recommendations generated!', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2.5">
          <Compass className="w-6 h-6 text-violet-500" /> AI Career Recommendation Engine
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Discover tailored technology career tracks grounded in your skills, academics, and
          strengths.
        </p>
      </div>

      {error && <AlertBanner type="error" title="AI Career Engine">{error}</AlertBanner>}

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-bold mb-4">Your Career Signals</h2>
          <form onSubmit={handleGenerate} className="space-y-4">
            <TagInput
              label="Technical Skills"
              tags={form.technicalSkills}
              onChange={(technicalSkills) => setForm({ ...form, technicalSkills })}
            />
            <TagInput
              label="Interests"
              tags={form.interests}
              onChange={(interests) => setForm({ ...form, interests })}
            />
            <TagInput
              label="Preferred Domains"
              tags={form.preferredDomains}
              onChange={(preferredDomains) => setForm({ ...form, preferredDomains })}
            />
            <TagInput
              label="Strengths"
              tags={form.strengths}
              onChange={(strengths) => setForm({ ...form, strengths })}
            />
            <TagInput
              label="Areas to Improve"
              tags={form.weaknesses}
              onChange={(weaknesses) => setForm({ ...form, weaknesses })}
            />

            <div>
              <label className="block text-xs font-medium mb-1">Academic CGPA (0-10)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={10}
                value={form.academicCgpa}
                onChange={(e) => setForm({ ...form, academicCgpa: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Career Goals</label>
              <textarea
                rows={3}
                value={form.careerGoals}
                onChange={(e) => setForm({ ...form, careerGoals: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
              />
            </div>

            <Button type="submit" loading={generating} className="w-full">
              <Sparkles className="w-4 h-4" /> Generate AI Career Matches
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-2 space-y-5">
          {loading ? (
            <SkeletonBlock className="h-72" />
          ) : !activeRecord ? (
            <Card className="p-10 text-center text-slate-500">
              Configure your skills and interests on the left and click Generate to discover your
              top AI career paths.
            </Card>
          ) : (
            <>
              <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">Overall Career Readiness Score</p>
                  <p className="text-3xl font-extrabold text-violet-500">
                    {activeRecord.readinessScore}/100
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="purple">{activeRecord.aiModelUsed || 'Gemini AI'}</Badge>
                  <span className="text-xs text-slate-400">
                    {new Date(activeRecord.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </Card>

              <div className="space-y-4">
                {activeRecord.recommendations.map((rec) => (
                  <Card key={rec.careerTitle} className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <h3 className="text-lg font-bold flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-violet-500" /> {rec.careerTitle}
                      </h3>
                      <Badge variant="success">{rec.matchPercentage}% Match</Badge>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {rec.summaryReason}
                    </p>

                    <div className="mt-4 grid sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="font-semibold text-slate-500 uppercase mb-1.5">
                          Required Skills & Stack
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {[...rec.requiredSkills, ...rec.recommendedTechnologies].slice(0, 10).map((s) => (
                            <Badge key={s} variant="blue">{s}</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500 uppercase mb-1.5">
                          Skill Gaps to Close
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {rec.skillGaps.map((g) => (
                            <Badge key={g} variant="warning">{g}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-200/70 dark:border-slate-800 grid sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <p className="font-semibold flex items-center gap-1 mb-1">
                          <FolderGit2 className="w-3.5 h-3.5 text-violet-500" /> Projects
                        </p>
                        <ul className="space-y-1 text-slate-500 dark:text-slate-400">
                          {rec.suggestedProjects.map((p, i) => <li key={i}>• {p}</li>)}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold flex items-center gap-1 mb-1">
                          <Award className="w-3.5 h-3.5 text-blue-500" /> Certifications
                        </p>
                        <ul className="space-y-1 text-slate-500 dark:text-slate-400">
                          {rec.recommendedCertifications.map((c, i) => <li key={i}>• {c}</li>)}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold mb-1">Opportunities</p>
                        <ul className="space-y-1 text-slate-500 dark:text-slate-400">
                          {rec.careerOpportunities.map((o, i) => <li key={i}>• {o}</li>)}
                        </ul>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              {history.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {history.map((h) => (
                    <button
                      key={h._id}
                      type="button"
                      onClick={() => setActiveRecord(h)}
                      className={`px-3 py-1.5 rounded-xl text-xs border ${
                        activeRecord._id === h._id
                          ? 'border-violet-500 bg-violet-500/15'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {h.recommendations?.[0]?.careerTitle || 'Report'} (
                      {new Date(h.createdAt).toLocaleDateString()})
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
