import { MapPin, RefreshCw, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { LeagueCode, MatchDetailResponse, MatchItem } from '../types/ligamx.ts';
import { MatchStatsCharts } from './MatchStatsCharts.tsx';
import { TeamLogo } from './TeamLogo.tsx';

interface MatchDetailModalProps {
  match: MatchItem | null;
  leagueCode: LeagueCode;
  onClose: () => void;
}

function formatFullDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-MX', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function MatchDetailModal({ match, leagueCode, onClose }: MatchDetailModalProps) {
  const [detail, setDetail] = useState<MatchDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(
    async (eventId: string, silent = false) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await fetch(
          `/api/ligamx/match/${encodeURIComponent(eventId)}?league=${encodeURIComponent(leagueCode)}`
        );
        if (!res.ok) {
          throw new Error('No se pudo cargar el detalle del partido.');
        }
        const data: MatchDetailResponse = await res.json();
        setDetail(data);
        setError(null);
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : 'Error al obtener datos del partido.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [leagueCode]
  );

  useEffect(() => {
    if (!match) {
      setDetail(null);
      setError(null);
      return;
    }
    loadDetail(match.id);
  }, [match, loadDetail]);

  // Auto-refresh live match details every 15s while modal is open
  useEffect(() => {
    if (!match) return;
    const isLive = (detail?.state || match.state) === 'in';
    if (!isLive) return;

    const timer = window.setInterval(() => {
      loadDetail(match.id, true);
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [match, detail?.state, loadDetail]);

  useEffect(() => {
    if (!match) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [match, onClose]);

  if (!match) return null;

  const active = detail || {
    id: match.id,
    date: match.date,
    state: match.state,
    statusLabel: match.statusLabel,
    clock: match.clock,
    venue: match.venue,
    attendance: null,
    home: match.home,
    away: match.away,
    series: match.series,
    keyEvents: [],
    stats: [],
  };

  const isLive = active.state === 'in';
  const isPre = active.state === 'pre';

  const highlights = detail
    ? detail.keyEvents.filter(
        (ev) =>
          ev.type === 'goal' ||
          ev.type === 'red-card' ||
          ev.type === 'yellow-card' ||
          ev.type === 'var'
      )
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="match-detail-title"
              className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900 truncate"
            >
              {active.series?.title ? `${active.series.title}` : 'Ficha del Partido'}
              {active.series?.legDisplay ? ` · ${active.series.legDisplay}` : ''}
            </h2>
            <p className="text-xs text-slate-500 capitalize truncate">
              {formatFullDateTime(active.date)}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => loadDetail(match.id)}
              disabled={loading}
              aria-label="Actualizar partido"
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ficha del partido"
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto divide-y divide-slate-200">
          {/* Scoreboard Header */}
          <div className="px-6 py-6 bg-slate-50/50">
            <div className="grid grid-cols-3 items-center gap-4">
              <div className="flex flex-col items-center text-center gap-2">
                <TeamLogo
                  src={active.home.logo}
                  name={active.home.name}
                  abbreviation={active.home.abbreviation}
                  size="lg"
                />
                <span className="text-sm font-semibold text-slate-900 leading-tight">
                  {active.home.shortName}
                </span>
                <span className="text-[11px] text-slate-500">Local</span>
              </div>

              <div className="flex flex-col items-center justify-center text-center">
                <span
                  className={`text-xs font-mono font-semibold mb-1.5 ${
                    isLive
                      ? 'text-red-600'
                      : isPre
                        ? 'text-emerald-700'
                        : 'text-slate-600'
                  }`}
                >
                  {isLive ? `${active.statusLabel} · ${active.clock}` : active.statusLabel}
                </span>

                <div className="font-mono tabular-nums text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                  {isPre ? 'vs' : `${active.home.score} – ${active.away.score}`}
                </div>

                {active.series?.note && (
                  <span className="mt-2 text-xs text-slate-500">{active.series.note}</span>
                )}
              </div>

              <div className="flex flex-col items-center text-center gap-2">
                <TeamLogo
                  src={active.away.logo}
                  name={active.away.name}
                  abbreviation={active.away.abbreviation}
                  size="lg"
                />
                <span className="text-sm font-semibold text-slate-900 leading-tight">
                  {active.away.shortName}
                </span>
                <span className="text-[11px] text-slate-500">Visitante</span>
              </div>
            </div>

            {active.venue && (
              <div className="mt-5 pt-4 border-t border-slate-200/80 flex items-center justify-center gap-2 text-xs text-slate-500">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  {active.venue.name}
                  {active.venue.city ? ` · ${active.venue.city}` : ''}
                </span>
                {active.attendance && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Asistencia: {active.attendance.toLocaleString('es-MX')}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="px-6 py-4 bg-rose-50 text-xs text-rose-800 flex items-center justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => loadDetail(match.id)}
                className="font-semibold underline cursor-pointer shrink-0"
              >
                Reintentar
              </button>
            </div>
          )}

          {loading && !detail ? (
            <div className="p-6 space-y-3 animate-pulse">
              <div className="h-4 w-40 bg-slate-100 rounded" />
              <div className="h-8 bg-slate-100 rounded" />
              <div className="h-8 bg-slate-100 rounded" />
              <div className="h-8 bg-slate-100 rounded" />
            </div>
          ) : (
            <>
              {/* Key Events */}
              {highlights.length > 0 && (
                <div className="px-6 py-5">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                    Incidencias principales
                  </h3>
                  <ul className="space-y-2.5">
                    {highlights.map((ev) => {
                      const isHome = ev.teamId === active.home.id;
                      return (
                        <li
                          key={ev.id}
                          className="flex items-start gap-3 text-xs text-slate-700"
                        >
                          <span className="font-mono tabular-nums font-semibold text-slate-900 w-9 shrink-0">
                            {ev.clock || `${ev.period}T`}
                          </span>
                          <span
                            className={`font-semibold shrink-0 w-24 ${
                              ev.type === 'goal'
                                ? 'text-emerald-700'
                                : ev.type === 'red-card'
                                  ? 'text-red-600'
                                  : ev.type === 'yellow-card'
                                    ? 'text-amber-700'
                                    : 'text-slate-600'
                            }`}
                          >
                            {ev.typeLabel}
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="font-medium text-slate-900">
                              {ev.participants.length > 0
                                ? ev.participants.join(', ')
                                : ev.teamName}
                            </span>
                            <span className="text-slate-500">
                              {' '}
                              · {isHome ? active.home.abbreviation : active.away.abbreviation}
                            </span>
                            {ev.text && (
                              <p className="text-slate-500 mt-0.5 leading-relaxed">{ev.text}</p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Data Visualization Charts for Finished Matches */}
              {active.state === 'post' && detail && detail.stats.length > 0 && (
                <MatchStatsCharts
                  home={active.home}
                  away={active.away}
                  stats={detail.stats}
                />
              )}

              {/* Team Stats */}
              {detail && detail.stats.length > 0 ? (
                <div className="px-6 py-5">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
                    Estadísticas del partido
                  </h3>
                  <div className="space-y-3.5">
                    {detail.stats.map((stat) => {
                      const total = stat.homeNumeric + stat.awayNumeric;
                      const homePct = total > 0 ? (stat.homeNumeric / total) * 100 : 50;
                      const awayPct = total > 0 ? (stat.awayNumeric / total) * 100 : 50;

                      return (
                        <div key={stat.key} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono tabular-nums font-semibold text-slate-900 w-14">
                              {stat.homeValue}
                            </span>
                            <span className="text-slate-600 font-medium text-center">
                              {stat.label}
                            </span>
                            <span className="font-mono tabular-nums font-semibold text-slate-900 w-14 text-right">
                              {stat.awayValue}
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-0.5">
                            <div
                              style={{ width: `${homePct}%` }}
                              className="h-full bg-emerald-700 transition-all duration-300"
                            />
                            <div
                              style={{ width: `${awayPct}%` }}
                              className="h-full bg-slate-400 transition-all duration-300"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                !loading && (
                  <div className="px-6 py-8 text-center text-xs text-slate-500">
                    {isPre
                      ? 'Las estadísticas e incidencias en vivo aparecerán cuando comience el partido.'
                      : 'No hay estadísticas detalladas disponibles para este encuentro.'}
                  </div>
                )
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
