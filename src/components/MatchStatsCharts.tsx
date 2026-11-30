import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { StatComparisonItem, TeamInfo } from '../types/ligamx.ts';

interface MatchStatsChartsProps {
  home: TeamInfo;
  away: TeamInfo;
  stats: StatComparisonItem[];
}

const HOME_COLOR = '#047857';
const AWAY_COLOR = '#64748b';

export function MatchStatsCharts({ home, away, stats }: MatchStatsChartsProps) {
  const possession = stats.find((s) => s.key === 'possessionPct');
  const shotsOnTarget = stats.find((s) => s.key === 'shotsOnTarget');
  const fouls = stats.find((s) => s.key === 'foulsCommitted');

  if (!possession && !shotsOnTarget && !fouls) {
    return null;
  }

  const possessionData = possession
    ? [
        { name: home.shortName, value: possession.homeNumeric, color: HOME_COLOR },
        { name: away.shortName, value: possession.awayNumeric, color: AWAY_COLOR },
      ]
    : [];

  const barData = [
    ...(shotsOnTarget
      ? [
          {
            metric: 'Tiros a puerta',
            home: shotsOnTarget.homeNumeric,
            away: shotsOnTarget.awayNumeric,
          },
        ]
      : []),
    ...(fouls
      ? [
          {
            metric: 'Faltas',
            home: fouls.homeNumeric,
            away: fouls.awayNumeric,
          },
        ]
      : []),
  ];

  return (
    <div className="px-6 py-5">
      <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
        <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-slate-900">
          Gráficos del partido
        </h3>

        <div className="flex items-center gap-4 text-xs text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-xs inline-block"
              style={{ backgroundColor: HOME_COLOR }}
            />
            <span className="font-medium truncate max-w-[120px]">{home.shortName}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-xs inline-block"
              style={{ backgroundColor: AWAY_COLOR }}
            />
            <span className="font-medium truncate max-w-[120px]">{away.shortName}</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
        {possession && (
          <div className="sm:col-span-5 flex flex-col items-center">
            <p className="text-xs font-medium text-slate-600 mb-2">Posesión (%)</p>
            <div className="relative w-full h-[170px] min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart>
                  <Pie
                    data={possessionData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={66}
                    startAngle={90}
                    endAngle={-270}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {possessionData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Posesión']}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono tabular-nums text-xs font-bold text-emerald-700">
                  {possession.homeValue}
                </span>
                <span className="font-mono tabular-nums text-[11px] font-medium text-slate-500">
                  {possession.awayValue}
                </span>
              </div>
            </div>
          </div>
        )}

        {barData.length > 0 && (
          <div className={possession ? 'sm:col-span-7' : 'sm:col-span-12'}>
            <p className="text-xs font-medium text-slate-600 mb-2 text-center sm:text-left">
              Tiros a puerta y faltas cometidas
            </p>
            <div className="w-full h-[170px] min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={barData}
                  margin={{ top: 18, right: 8, left: -18, bottom: 0 }}
                  barGap={6}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="metric"
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                    }}
                  />
                  <Bar
                    dataKey="home"
                    name={home.shortName}
                    fill={HOME_COLOR}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={34}
                  >
                    <LabelList
                      dataKey="home"
                      position="top"
                      style={{
                        fontSize: '11px',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontWeight: 600,
                        fill: '#0f172a',
                      }}
                    />
                  </Bar>
                  <Bar
                    dataKey="away"
                    name={away.shortName}
                    fill={AWAY_COLOR}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={34}
                  >
                    <LabelList
                      dataKey="away"
                      position="top"
                      style={{
                        fontSize: '11px',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontWeight: 600,
                        fill: '#475569',
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
