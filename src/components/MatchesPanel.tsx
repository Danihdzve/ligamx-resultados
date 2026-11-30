import { ChevronRight, X } from 'lucide-react';
import type { CalendarDateOption, MatchItem, MatchState } from '../types/ligamx.ts';
import { TeamLogo } from './TeamLogo.tsx';

type StatusFilter = 'all' | MatchState;

interface MatchesPanelProps {
  matches: MatchItem[];
  calendarDates: CalendarDateOption[];
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  statusFilter: StatusFilter;
  onChangeStatusFilter: (filter: StatusFilter) => void;
  selectedTeamId: string | null;
  selectedTeamName: string | null;
  onClearTeamFilter: () => void;
  onSelectMatch: (match: MatchItem) => void;
  isLoading: boolean;
}

function formatMatchDateTime(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('es-MX', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return '';
  }
}

function formatCalendarOption(dateKey: string): string {
  const year = Number(dateKey.slice(0, 4));
  const month = Number(dateKey.slice(4, 6)) - 1;
  const day = Number(dateKey.slice(6, 8));
  const dt = new Date(Date.UTC(year, month, day, 12, 0, 0));
  return new Intl.DateTimeFormat('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function MatchesPanel({
  matches,
  calendarDates,
  selectedDate,
  onSelectDate,
  statusFilter,
  onChangeStatusFilter,
  selectedTeamId,
  selectedTeamName,
  onClearTeamFilter,
  onSelectMatch,
  isLoading,
}: MatchesPanelProps) {
  const filteredMatches = matches.filter((m) => {
    if (statusFilter !== 'all' && m.state !== statusFilter) return false;
    if (selectedTeamId && m.home.id !== selectedTeamId && m.away.id !== selectedTeamId) {
      return false;
    }
    return true;
  });

  const liveCount = matches.filter((m) => m.state === 'in').length;
  const twoWeeksAheadMs = Date.now() + 14 * 24 * 3600_000;
  const relevantDates = calendarDates.filter(
    (c) => new Date(c.isoDate).getTime() <= twoWeeksAheadMs
  );
  const recentCalendarOptions = (relevantDates.length > 0 ? relevantDates : calendarDates)
    .slice(-25)
    .reverse();

  const filterButtons: { id: StatusFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'in', label: liveCount > 0 ? `En vivo (${liveCount})` : 'En vivo' },
    { id: 'post', label: 'Finalizados' },
    { id: 'pre', label: 'Próximos' },
  ];

  return (
    <section
      id="resultados"
      aria-labelledby="resultados-heading"
      className="scroll-mt-4 bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2
            id="resultados-heading"
            className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900"
          >
            Partidos y Resultados
          </h2>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <span className="sr-only">Seleccionar fecha de jornada</span>
            <select
              value={selectedDate}
              onChange={(e) => onSelectDate(e.target.value)}
              aria-label="Filtrar por fecha"
              className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer"
            >
              <option value="recent">Últimos días y hoy</option>
              {recentCalendarOptions.map((opt) => (
                <option key={opt.dateKey} value={opt.dateKey}>
                  {formatCalendarOption(opt.dateKey)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div
            role="tablist"
            aria-label="Filtrar partidos por estado"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {filterButtons.map((btn) => {
              const active = statusFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onChangeStatusFilter(btn.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          {selectedTeamId && selectedTeamName && (
            <button
              type="button"
              onClick={onClearTeamFilter}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Club: {selectedTeamName}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="divide-y divide-slate-100" aria-busy="true" aria-label="Cargando partidos">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="px-5 py-4 animate-pulse space-y-3">
              <div className="flex justify-between">
                <div className="h-3 w-36 bg-slate-100 rounded" />
                <div className="h-3 w-16 bg-slate-100 rounded" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <div className="h-5 w-40 bg-slate-100 rounded" />
                  <div className="h-5 w-6 bg-slate-100 rounded" />
                </div>
                <div className="flex justify-between items-center">
                  <div className="h-5 w-36 bg-slate-100 rounded" />
                  <div className="h-5 w-6 bg-slate-100 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-900">
            No hay partidos para este filtro
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Prueba cambiando el estado o seleccionando otra fecha del calendario.
          </p>
          {(statusFilter !== 'all' || selectedTeamId || selectedDate !== 'recent') && (
            <button
              type="button"
              onClick={() => {
                onChangeStatusFilter('all');
                onClearTeamFilter();
                if (selectedDate !== 'recent') onSelectDate('recent');
              }}
              className="mt-4 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Ver todos los partidos recientes
            </button>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {filteredMatches.map((match) => {
            const isLive = match.state === 'in';
            const isPre = match.state === 'pre';
            const isPost = match.state === 'post';

            return (
              <li key={match.id}>
                <button
                  type="button"
                  onClick={() => onSelectMatch(match)}
                  className="w-full text-left px-5 py-4 hover:bg-slate-50/80 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-emerald-50/50 group"
                >
                  <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-2.5">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span>{formatMatchDateTime(match.date)}</span>
                      {match.series?.legDisplay && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-slate-700">
                            {match.series.legDisplay}
                          </span>
                        </>
                      )}
                      {match.venue && (
                        <>
                          <span aria-hidden="true" className="hidden sm:inline">
                            ·
                          </span>
                          <span className="hidden sm:inline truncate">{match.venue.name}</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
                      {isLive ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-red-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                          <span>{match.statusLabel}</span>
                          {match.clock && <span>{match.clock}</span>}
                        </span>
                      ) : isPost ? (
                        <span className="font-medium text-slate-600">{match.statusLabel}</span>
                      ) : (
                        <span className="font-medium text-emerald-700">{match.statusLabel}</span>
                      )}
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 transition-colors" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamLogo
                          src={match.home.logo}
                          name={match.home.name}
                          abbreviation={match.home.abbreviation}
                          size="sm"
                        />
                        <span
                          className={`text-sm truncate ${
                            isPost && match.home.winner
                              ? 'font-semibold text-slate-900'
                              : isPost && match.away.winner
                                ? 'font-normal text-slate-500'
                                : 'font-medium text-slate-900'
                          }`}
                        >
                          {match.home.shortName}
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">Local</span>
                      </div>

                      <span
                        className={`font-mono tabular-nums text-base font-semibold w-7 text-right ${
                          isLive
                            ? 'text-red-600'
                            : isPre
                              ? 'text-slate-400'
                              : match.home.winner
                                ? 'text-slate-900'
                                : 'text-slate-600'
                        }`}
                      >
                        {isPre ? '—' : match.home.score}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamLogo
                          src={match.away.logo}
                          name={match.away.name}
                          abbreviation={match.away.abbreviation}
                          size="sm"
                        />
                        <span
                          className={`text-sm truncate ${
                            isPost && match.away.winner
                              ? 'font-semibold text-slate-900'
                              : isPost && match.home.winner
                                ? 'font-normal text-slate-500'
                                : 'font-medium text-slate-900'
                          }`}
                        >
                          {match.away.shortName}
                        </span>
                      </div>

                      <span
                        className={`font-mono tabular-nums text-base font-semibold w-7 text-right ${
                          isLive
                            ? 'text-red-600'
                            : isPre
                              ? 'text-slate-400'
                              : match.away.winner
                                ? 'text-slate-900'
                                : 'text-slate-600'
                        }`}
                      >
                        {isPre ? '—' : match.away.score}
                      </span>
                    </div>
                  </div>

                  {match.series?.note && (
                    <p className="mt-2.5 text-xs text-slate-500 truncate">
                      {match.series.title ? `${match.series.title} · ` : ''}
                      {match.series.note}
                    </p>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
