import { useEffect, useState } from 'react';
import { GraduationCap, Scale, ShieldAlert, Sparkles, CheckSquare, Square } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  Card,
  Button,
  Badge,
  AlertBanner,
  SkeletonBlock
} from '../../components/ui/Primitives.jsx';

export default function AdmissionAssistantPage() {
  const { notify } = useToast();
  const [form, setForm] = useState({
    examName: 'JEE Main',
    rank: '1450',
    percentile: '99.85',
    score: '',
    category: 'OPEN',
    domicileState: 'Delhi',
    preferredBranches: 'Computer Science, Information Technology',
    maxAnnualBudgetInr: '450000',
    preferredLocations: ''
  });

  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [colleges, setColleges] = useState([]);
  const [compareIds, setCompareIds] = useState([]);
  const [comparisonData, setComparisonData] = useState([]);
  const [evaluating, setEvaluating] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/admissions/colleges')
      .then((res) => setColleges(res.data.colleges || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoadingCatalog(false));
  }, []);

  const handleEvaluate = async (e) => {
    e.preventDefault();
    setEvaluating(true);
    setError('');
    try {
      const payload = {
        examName: form.examName,
        rank: form.rank ? Number(form.rank) : undefined,
        percentile: form.percentile ? Number(form.percentile) : undefined,
        score: form.score ? Number(form.score) : undefined,
        category: form.category,
        domicileState: form.domicileState,
        preferredBranches: form.preferredBranches
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        maxAnnualBudgetInr: form.maxAnnualBudgetInr ? Number(form.maxAnnualBudgetInr) : undefined,
        preferredLocations: form.preferredLocations
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      };

      const res = await apiRequest('/admissions/evaluate', {
        method: 'POST',
        body: payload
      });
      setResult(res.data);
      notify('Verified cutoff evaluation completed.', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setEvaluating(false);
    }
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  };

  const handleCompare = async () => {
    if (compareIds.length < 2) {
      notify('Select at least 2 colleges to compare.', 'error');
      return;
    }
    try {
      const res = await apiRequest(`/admissions/compare?ids=${compareIds.join(',')}`);
      setComparisonData(res.data || []);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const confidenceBadge = (level) => {
    if (level === 'High') return <Badge variant="success">High Confidence</Badge>;
    if (level === 'Moderate') return <Badge variant="warning">Moderate</Badge>;
    if (level === 'Reach') return <Badge variant="purple">Reach</Badge>;
    return <Badge variant="default">Insufficient Data</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2.5">
          <GraduationCap className="w-6 h-6 text-violet-500" /> AI Admission Assistant
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Transparent cutoff analysis & college comparison across JEE Main, JEE Advanced, and CUET
          using verified institutional reference records.
        </p>
      </div>

      {error && <AlertBanner type="error">{error}</AlertBanner>}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Intake Form */}
        <Card className="p-6 lg:col-span-1">
          <h2 className="text-base font-bold mb-4">Your Entrance Profile</h2>
          <form onSubmit={handleEvaluate} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Entrance Examination</label>
              <select
                value={form.examName}
                onChange={(e) => setForm({ ...form, examName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
              >
                <option value="JEE Main">JEE Main</option>
                <option value="JEE Advanced">JEE Advanced</option>
                <option value="CUET">CUET (UG)</option>
              </select>
            </div>

            {form.examName !== 'CUET' ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Rank (CRL/Cat)</label>
                  <input
                    type="number"
                    min={1}
                    value={form.rank}
                    onChange={(e) => setForm({ ...form, rank: e.target.value })}
                    placeholder="e.g. 1450"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Percentile</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    max={100}
                    value={form.percentile}
                    onChange={(e) => setForm({ ...form, percentile: e.target.value })}
                    placeholder="99.85"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium mb-1">CUET Normalized Score</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={form.score}
                  onChange={(e) => setForm({ ...form, score: e.target.value })}
                  placeholder="e.g. 740"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                >
                  {['OPEN', 'OBC-NCL', 'EWS', 'SC', 'ST', 'PWD'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Domicile State</label>
                <input
                  type="text"
                  required
                  value={form.domicileState}
                  onChange={(e) => setForm({ ...form, domicileState: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Preferred Branches (comma-separated)</label>
              <input
                type="text"
                value={form.preferredBranches}
                onChange={(e) => setForm({ ...form, preferredBranches: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Max Annual Fee (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={form.maxAnnualBudgetInr}
                  onChange={(e) => setForm({ ...form, maxAnnualBudgetInr: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Preferred Cities/States</label>
                <input
                  type="text"
                  value={form.preferredLocations}
                  onChange={(e) => setForm({ ...form, preferredLocations: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1126] text-sm"
                />
              </div>
            </div>

            <Button type="submit" loading={evaluating} className="w-full">
              <Sparkles className="w-4 h-4" /> Evaluate Admission Options
            </Button>
          </form>
        </Card>

        {/* Results Column */}
        <div className="lg:col-span-2 space-y-6">
          {result && (
            <>
              <AlertBanner type="info" title="Transparency Notice">
                {result.evaluation.disclaimer}
              </AlertBanner>

              {result.aiWarning && (
                <AlertBanner type="warning" title="AI Counselling Summary Unavailable">
                  {result.aiWarning} Verified database cutoff matches are still shown below.
                </AlertBanner>
              )}

              {result.aiGuidance && (
                <Card className="p-6 border-violet-500/35">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-base font-bold flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-violet-500" /> AI Counselling Guidance
                    </h2>
                    <Badge variant="purple">{result.aiModelUsed}</Badge>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {result.aiGuidance.overallStrategy}
                  </p>
                  <div className="mt-4 grid sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase text-slate-500 mb-2">
                        Counselling Strategy
                      </p>
                      <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                        {result.aiGuidance.shortlistAdvice.map((tip, i) => (
                          <li key={i}>• {tip}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase text-slate-500 mb-2">FAQs</p>
                      <div className="space-y-2 text-xs">
                        {result.aiGuidance.faqAnswers.map((f, i) => (
                          <div key={i}>
                            <p className="font-semibold text-slate-800 dark:text-slate-200">{f.question}</p>
                            <p className="text-slate-500 dark:text-slate-400">{f.answer}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              )}

              <Card className="p-6">
                <h2 className="text-base font-bold mb-4">
                  Matched Colleges & Verified Cutoffs ({result.evaluation.matches.length})
                </h2>
                {result.evaluation.matches.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No exact cutoff matches within your filters. Try expanding your budget, branch
                    keywords, or checking the full college directory below.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {result.evaluation.matches.map((m, idx) => (
                      <div
                        key={`${m.collegeId}-${m.branch}-${idx}`}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1126] border border-slate-200/80 dark:border-slate-800"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm">{m.collegeName}</p>
                            <p className="text-xs text-slate-500">
                              {m.branch} • {m.city}, {m.state} • {m.institutionType}
                            </p>
                          </div>
                          {confidenceBadge(m.confidenceLevel)}
                        </div>
                        <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-300">
                          <span>Fee: ₹{m.annualFeeInr?.toLocaleString('en-IN')}/yr</span>
                          <span>Median CTC: {m.medianPackageLpa} LPA</span>
                          <span>Placement: {m.placementRatePercent}%</span>
                          <span>NIRF #{m.nirfRank}</span>
                        </div>
                        <p className="mt-2 text-xs text-violet-600 dark:text-violet-300 font-medium">
                          {m.comparisonMetric}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Source: {m.sourceReference}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </>
          )}

          {/* College Directory & Comparison */}
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold">Verified College Comparison Directory</h2>
                <p className="text-xs text-slate-500">Select 2–4 colleges to compare fees, placements, and eligibility.</p>
              </div>
              <Button variant="secondary" size="sm" onClick={handleCompare}>
                <Scale className="w-4 h-4" /> Compare ({compareIds.length})
              </Button>
            </div>

            {loadingCatalog ? (
              <SkeletonBlock className="h-40" />
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {colleges.map((c) => {
                  const selected = compareIds.includes(c._id);
                  return (
                    <div
                      key={c._id}
                      onClick={() => toggleCompare(c._id)}
                      className={`cursor-pointer p-3.5 rounded-xl border transition-all ${
                        selected
                          ? 'border-violet-500 bg-violet-500/10'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1126]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">{c.shortName || c.name}</p>
                          <p className="text-xs text-slate-500">
                            {c.city}, {c.state} • {c.acceptedExams.join(', ')}
                          </p>
                        </div>
                        {selected ? (
                          <CheckSquare className="w-4 h-4 text-violet-500 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </div>
                      <div className="mt-2 flex gap-3 text-xs text-slate-500">
                        <span>₹{(c.annualFeeInr / 100000).toFixed(2)}L/yr</span>
                        <span>Median {c.medianPackageLpa} LPA</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {comparisonData.length >= 2 && (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-2 pr-4">Metric</th>
                      {comparisonData.map((c) => (
                        <th key={c._id} className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                          {c.shortName || c.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                    <tr>
                      <td className="py-2.5 pr-4 font-medium">Type & NIRF</td>
                      {comparisonData.map((c) => (
                        <td key={c._id} className="py-2.5 px-3">{c.institutionType} (#{c.nirfRank})</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-medium">Annual Fee</td>
                      {comparisonData.map((c) => (
                        <td key={c._id} className="py-2.5 px-3">₹{c.annualFeeInr.toLocaleString('en-IN')}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-medium">Median / Highest CTC</td>
                      {comparisonData.map((c) => (
                        <td key={c._id} className="py-2.5 px-3">{c.medianPackageLpa} / {c.highestPackageLpa} LPA</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-medium">Placement Rate</td>
                      {comparisonData.map((c) => (
                        <td key={c._id} className="py-2.5 px-3">{c.placementRatePercent}%</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-medium">Eligibility</td>
                      {comparisonData.map((c) => (
                        <td key={c._id} className="py-2.5 px-3">{c.eligibilitySummary}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
