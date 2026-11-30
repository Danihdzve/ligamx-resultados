import { Award, CalendarClock, Flame, Radio, Trophy } from 'lucide-react';
import type { MatchItem, ScorerEntry, StandingEntry } from '../types/ligamx.ts';
import { TeamLogo } from './TeamLogo.tsx';

interface LeagueHighlightsProps {
  standings: StandingEntry[];
  matches: MatchItem[];
  topScorers: ScorerEntry[];
  isLoading: boolean;
  onSelectTeam: (teamId: string, teamName: string) => void;
  onSelectMatch: (match: MatchItem) => void;
  onFilterLive: () => void;
  onViewTopScorers: () => void;
}

function formatShortKickoff(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-MX', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return 'Próximamente';
  }
}

export function LeagueHighlights({
  standings,
  matches,
  topScorers,
  isLoading,
  onSelectTeam,
  onSelectMatch,
  onFilterLive,
  onViewTopScorers,
}: LeagueHighlightsProps) {
  if (isLoading && standings.length === 0 && matches.length === 0 && topScorers.length === 0) {
    return (
      <section
        aria-label="Resumen de la jornada"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white border border-slate-200 rounded-xl px-4 py-3.5 animate-pulse space-y-2"
          >
            <div className="h-3 w-24 bg-slate-100 rounded" />
            <div className="h-5 w-36 bg-slate-200 rounded" />
            <div className="h-3 w-28 bg-slate-100 rounded" />
          </div>
        ))}
      </section>
    );
  }

  if (standings.length === 0 && matches.length === 0 && topScorers.length === 0) {
    return null;
  }

  const leader = standings[0] || null;
  const topScorer = topScorers[0] || null;
  const bestAttack =
    standings.length > 0
      ? [...standings].sort((a, b) => b.goalsFor - a.goalsFor || a.rank - b.rank)[0]
      : null;

  const liveMatches = matches.filter((m) => m.state === 'in');
  const nextMatch = matches
    .filter((m) => m.state === 'pre')
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0] || null;

  return (
    <section
      aria-label="Resumen rápido de la liga"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
    >
      {/* Card 1: Leader */}
      <button
        type="button"
        disabled={!leader}
        onClick={() => leader && onSelectTeam(leader.teamId, leader.name)}
        className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-4 py-3.5 transition-colors cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
      >
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span>Líder actual</span>
          <Trophy className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        </div>
        {leader ? (
          <>
            <div className="mt-2 flex items-center gap-2.5 min-w-0">
              <TeamLogo
                src={leader.logo}
                name={leader.name}
                abbreviation={leader.abbreviation}
                size="sm"
              />
              <span className="text-sm font-semibold text-slate-900 truncate">
                {leader.name}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 font-mono tabular-nums truncate">
              {leader.points} pts · {leader.wins}G-{leader.draws}E-{leader.losses}P · DIF{' '}
              {leader.goalDifference > 0 ? `+${leader.goalDifference}` : leader.goalDifference}
            </p>
          </>
        ) : (
          <p className="mt-2 text-xs text-slate-500">Sin datos de clasificación</p>
        )}
      </button>

      {/* Card 2: Live now or Next Kickoff */}
      {liveMatches.length > 0 ? (
        <button
          type="button"
          onClick={() => {
            if (liveMatches.length === 1) {
              onSelectMatch(liveMatches[0]);
            } else {
              onFilterLive();
            }
          }}
          className="text-left bg-white border border-emerald-200 hover:border-emerald-300 rounded-xl px-4 py-3.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-emerald-700">
            <span>En vivo ahora</span>
            <Radio className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-900 truncate tabular-nums">
            {liveMatches.length === 1
              ? `${liveMatches[0].home.shortName} ${liveMatches[0].home.score} - ${liveMatches[0].away.score} ${liveMatches[0].away.shortName}`
              : `${liveMatches.length} partidos disputándose`}
          </p>
          <p className="mt-1.5 text-xs text-slate-600 truncate">
            {liveMatches.length === 1
              ? `${liveMatches[0].statusLabel} · Ver ficha`
              : 'Haz clic para filtrar en vivo'}
          </p>
        </button>
      ) : (
        <button
          type="button"
          disabled={!nextMatch}
          onClick={() => nextMatch && onSelectMatch(nextMatch)}
          className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-4 py-3.5 transition-colors cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span>Próximo partido</span>
            <CalendarClock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          </div>
          {nextMatch ? (
            <>
              <p className="mt-2 text-sm font-semibold text-slate-900 truncate">
                {nextMatch.home.shortName} vs {nextMatch.away.shortName}
              </p>
              <p className="mt-1.5 text-xs text-slate-600 font-mono tabular-nums truncate">
                {formatShortKickoff(nextMatch.date)}
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm font-semibold text-slate-900 truncate tabular-nums">
                {matches.length} partidos cargados
              </p>
              <p className="mt-1.5 text-xs text-slate-600 truncate">
                Sin encuentros pendientes en esta fecha
              </p>
            </>
          )}
        </button>
      )}

      {/* Card 3: Top Scorer */}
      <button
        type="button"
        disabled={!topScorer}
        onClick={onViewTopScorers}
        className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-4 py-3.5 transition-colors cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
      >
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span>Líder goleador</span>
          <Award className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        </div>
        {topScorer ? (
          <>
            <div className="mt-2 flex items-center gap-2.5 min-w-0">
              <TeamLogo
                src={topScorer.teamLogo}
                name={topScorer.teamName}
                abbreviation={topScorer.teamAbbreviation}
                size="sm"
              />
              <span className="text-sm font-semibold text-slate-900 truncate">
                {topScorer.name}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 font-mono tabular-nums truncate">
              {topScorer.goals} {topScorer.goals === 1 ? 'gol' : 'goles'} · {topScorer.teamName} ·{' '}
              {topScorer.appearances} PJ
            </p>
          </>
        ) : (
          <p className="mt-2 text-xs text-slate-500">Sin datos de goleo aún</p>
        )}
      </button>

      {/* Card 4: Best Offense */}
      <button
        type="button"
        disabled={!bestAttack}
        onClick={() => bestAttack && onSelectTeam(bestAttack.teamId, bestAttack.name)}
        className="text-left bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-4 py-3.5 transition-colors cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
      >
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span>Mejor ofensiva</span>
          <Flame className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        </div>
        {bestAttack ? (
          <>
            <div className="mt-2 flex items-center gap-2.5 min-w-0">
              <TeamLogo
                src={bestAttack.logo}
                name={bestAttack.name}
                abbreviation={bestAttack.abbreviation}
                size="sm"
              />
              <span className="text-sm font-semibold text-slate-900 truncate">
                {bestAttack.name}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 font-mono tabular-nums truncate">
              {bestAttack.goalsFor} goles a favor en {bestAttack.gamesPlayed} PJ
            </p>
          </>
        ) : (
          <p className="mt-2 text-xs text-slate-500">Sin datos ofensivos</p>
        )}
      </button>
    </section>
  );
}
