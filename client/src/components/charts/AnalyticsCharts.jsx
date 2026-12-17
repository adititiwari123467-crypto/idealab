import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar
} from 'recharts';

export function TrendAreaChart({ data = [], dataKey, xKey = 'label', color = '#7C3AED', unit = '%' }) {
  if (!data.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-400">
        No trend data available yet.
      </div>
    );
  }
  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.35} />
              <stop offset="95%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
          <XAxis dataKey={xKey} tick={{ fontSize: 12, fill: '#94a3b8' }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#94a3b8' }} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0F1631',
              borderColor: 'rgba(124,58,237,0.35)',
              borderRadius: '12px',
              color: '#f8fafc'
            }}
            formatter={(val) => [`${val}${unit}`, 'Score']}
          />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2.5}
            fill={`url(#grad-${dataKey})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SubjectBarChart({ data = [], dataKey = 'averagePercentage', xKey = 'subjectCode', color = '#3B82F6' }) {
  if (!data.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-400">
        No subject assessment data recorded yet.
      </div>
    );
  }
  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
          <XAxis dataKey={xKey} tick={{ fontSize: 12, fill: '#94a3b8' }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#94a3b8' }} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0F1631',
              borderColor: 'rgba(59,130,246,0.35)',
              borderRadius: '12px',
              color: '#f8fafc'
            }}
          />
          <Bar dataKey={dataKey} fill={color} radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScoreRadarChart({ breakdown }) {
  if (!breakdown) return null;
  const chartData = [
    { metric: 'Skills Match', score: breakdown.skillsMatch || 0 },
    { metric: 'Impact', score: breakdown.experienceImpact || 0 },
    { metric: 'ATS Format', score: breakdown.atsFormatting || 0 },
    { metric: 'Projects', score: breakdown.projectQuality || 0 },
    { metric: 'Education', score: breakdown.educationClarity || 0 }
  ];

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={chartData}>
          <PolarGrid stroke="rgba(148,163,184,0.2)" />
          <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: '#94a3b8' }} />
          <Radar
            name="Resume Score"
            dataKey="score"
            stroke="#7C3AED"
            fill="#7C3AED"
            fillOpacity={0.35}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0F1631',
              borderColor: 'rgba(124,58,237,0.35)',
              borderRadius: '12px',
              color: '#f8fafc'
            }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
