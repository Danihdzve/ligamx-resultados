import type { MatchItem } from '../types/ligamx.ts';
import { TeamLogo } from './TeamLogo.tsx';

interface LiguillaBracketProps {
  matches: MatchItem[];
  onSelectMatch: (match: MatchItem) => void;
}

interface SeriesSummary {
  key: string;
  title: string;
  teamA: MatchItem['home'];
  teamB: MatchItem['away'];
  latestMatch: MatchItem;
  completed: boolean;
  note: string;
}

export function LiguillaBracket({ matches, onSelectMatch }: LiguillaBracketProps) {
  const seriesMatches = matches.filter((m) => m.series !== null);
  if (seriesMatches.length === 0) {
    return null;
  }

  // Group 1st/2nd leg matches by sorted team IDs + series title
  const grouped = new Map<string, SeriesSummary>();
  for (const match of seriesMatches) {
    const ids = [match.home.id, match.away.id].sort();
    const key = `${match.series?.title || 'Serie'}:${ids.join('-')}`;
    const existing = grouped.get(key);

    if (!existing) {
      grouped.set(key, {
        key,
        title: match.series?.title || 'Liguilla',
        teamA: match.home,
        teamB: match.away,
        latestMatch: match,
        completed: Boolean(match.series?.completed),
        note: match.series?.note || '',
      });
    } else {
      // Keep the most recent leg as the primary clickable match
      const existingTime = new Date(existing.latestMatch.date).getTime();
      const candidateTime = new Date(match.date).getTime();
      if (candidateTime >= existingTime) {
        grouped.set(key, {
          key,
          title: match.series?.title || existing.title,
          teamA: match.home,
          teamB: match.away,
          latestMatch: match,
          completed: Boolean(match.series?.completed),
          note: match.series?.note || existing.note,
        });
      }
    }
  }

  const seriesList = Array.from(grouped.values());

  return (
    <section
      id="liguilla"
      aria-labelledby="liguilla-heading"
      className="scroll-mt-4 bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2
            id="liguilla-heading"
            className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900"
          >
            Series de Liguilla
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Marcadores globales en tiempo real de la fase eliminatoria
          </p>
        </div>
        <span className="text-xs font-medium text-slate-600">
          {seriesList[0]?.title}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        {seriesList.map((serie) => {
          const aggA = serie.teamA.aggregateScore ?? Number(serie.teamA.score || 0);
          const aggB = serie.teamB.aggregateScore ?? Number(serie.teamB.score || 0);
          const isLive = serie.latestMatch.state === 'in';

          return (
            <button
              key={serie.key}
              type="button"
              onClick={() => onSelectMatch(serie.latestMatch)}
              className="p-5 text-left hover:bg-slate-50/80 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-emerald-50/50 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  {serie.latestMatch.series?.legDisplay || 'Serie'}
                </span>
                <span
                  className={`font-mono tabular-nums font-medium ${
                    isLive
                      ? 'text-red-600'
                      : serie.completed
                        ? 'text-slate-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {isLive
                    ? `${serie.latestMatch.statusLabel} ${serie.latestMatch.clock}`
                    : serie.completed
                      ? 'Serie definida'
                      : serie.latestMatch.statusLabel}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <TeamLogo
                      src={serie.teamA.logo}
                      name={serie.teamA.name}
                      abbreviation={serie.teamA.abbreviation}
                      size="sm"
                    />
                    <span className="text-sm font-medium text-slate-900 truncate">
                      {serie.teamA.shortName}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-base font-bold text-slate-900">
                    {aggA}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <TeamLogo
                      src={serie.teamB.logo}
                      name={serie.teamB.name}
                      abbreviation={serie.teamB.abbreviation}
                      size="sm"
                    />
                    <span className="text-sm font-medium text-slate-900 truncate">
                      {serie.teamB.shortName}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-base font-bold text-slate-900">
                    {aggB}
                  </span>
                </div>
              </div>

              {serie.note && (
                <p className="text-xs text-slate-500 truncate">{serie.note}</p>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
