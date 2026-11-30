import { Search, X } from 'lucide-react';
import { useState } from 'react';
import type { StandingEntry, ZoneType } from '../types/ligamx.ts';
import { TeamLogo } from './TeamLogo.tsx';

function getZoneRankClass(zoneType: ZoneType): string {
  switch (zoneType) {
    case 'playoff':
    case 'ucl':
      return 'text-emerald-700';
    case 'uel':
      return 'text-sky-700';
    case 'uecl':
    case 'relegation-playoff':
      return 'text-amber-700';
    case 'relegation':
      return 'text-rose-700';
    default:
      return 'text-slate-500';
  }
}

interface StandingsTableProps {
  standings: StandingEntry[];
  title: string;
  selectedTeamId: string | null;
  onSelectTeam: (teamId: string, teamName: string) => void;
  isLoading: boolean;
}

export function StandingsTable({
  standings,
  title,
  selectedTeamId,
  onSelectTeam,
  isLoading,
}: StandingsTableProps) {
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();
  const filteredStandings = normalizedQuery
    ? standings.filter(
        (row) =>
          row.name.toLowerCase().includes(normalizedQuery) ||
          row.abbreviation.toLowerCase().includes(normalizedQuery)
      )
    : standings;

  return (
    <section
      id="tabla-general"
      aria-labelledby="tabla-heading"
      className="scroll-mt-4 bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2
            id="tabla-heading"
            className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900"
          >
            Tabla General
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {title} · Haz clic en un club para filtrar sus partidos
          </p>
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar club..."
            aria-label="Buscar club en la tabla general"
            className="w-full pl-8 pr-8 py-1.5 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-transparent"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="p-5 space-y-2.5 animate-pulse" aria-busy="true" aria-label="Cargando tabla">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div key={idx} className="h-9 bg-slate-100 rounded" />
          ))}
        </div>
      ) : filteredStandings.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-900">No se encontró ningún club</p>
          <p className="mt-1 text-xs text-slate-500">
            No hay coincidencias para "{query}".
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-3 px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Mostrar todos los clubes
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                <th scope="col" className="py-2.5 pl-5 pr-2 w-10 text-center">
                  Pos
                </th>
                <th scope="col" className="py-2.5 px-2 min-w-[160px]">
                  Club
                </th>
                <th scope="col" className="py-2.5 px-2 text-right font-mono" title="Partidos jugados">
                  PJ
                </th>
                <th scope="col" className="py-2.5 px-2 text-right font-mono" title="Partidos ganados">
                  G
                </th>
                <th scope="col" className="py-2.5 px-2 text-right font-mono" title="Empates">
                  E
                </th>
                <th scope="col" className="py-2.5 px-2 text-right font-mono" title="Partidos perdidos">
                  P
                </th>
                <th
                  scope="col"
                  className="py-2.5 px-2 text-right font-mono hidden sm:table-cell"
                  title="Goles a favor"
                >
                  GF
                </th>
                <th
                  scope="col"
                  className="py-2.5 px-2 text-right font-mono hidden sm:table-cell"
                  title="Goles en contra"
                >
                  GC
                </th>
                <th scope="col" className="py-2.5 px-2 text-right font-mono" title="Diferencia de goles">
                  DIF
                </th>
                <th scope="col" className="py-2.5 pl-2 pr-5 text-right font-mono text-slate-900" title="Puntos">
                  PTS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStandings.map((row, index) => {
                const isSelected = selectedTeamId === row.teamId;
                const nextRow = filteredStandings[index + 1];
                const isZoneBoundary =
                  !normalizedQuery && nextRow && nextRow.zoneType !== row.zoneType;
                const gdFormatted =
                  row.goalDifference > 0 ? `+${row.goalDifference}` : String(row.goalDifference);

                return (
                  <tr
                    key={row.teamId}
                    onClick={() => onSelectTeam(row.teamId, row.name)}
                    className={`h-10.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50/80 hover:bg-emerald-50'
                        : 'hover:bg-slate-50/90'
                    } ${isZoneBoundary ? 'border-b-2 border-slate-300/80' : ''}`}
                  >
                    <td className="py-2 pl-5 pr-2 text-center font-mono tabular-nums text-xs font-semibold">
                      <span className={getZoneRankClass(row.zoneType)}>{row.rank}</span>
                    </td>
                    <td className="py-2 px-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamLogo
                          src={row.logo}
                          name={row.name}
                          abbreviation={row.abbreviation}
                          size="sm"
                        />
                        <span className="font-medium text-slate-900 truncate">{row.name}</span>
                      </div>
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-600">
                      {row.gamesPlayed}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-600">
                      {row.wins}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-600">
                      {row.draws}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-600">
                      {row.losses}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-600 hidden sm:table-cell">
                      {row.goalsFor}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-600 hidden sm:table-cell">
                      {row.goalsAgainst}
                    </td>
                    <td
                      className={`py-2 px-2 text-right font-mono tabular-nums font-medium ${
                        row.goalDifference > 0
                          ? 'text-emerald-700'
                          : row.goalDifference < 0
                            ? 'text-rose-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {gdFormatted}
                    </td>
                    <td className="py-2 pl-2 pr-5 text-right font-mono tabular-nums font-bold text-slate-900">
                      {row.points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between gap-4 flex-wrap text-xs text-slate-500">
        <div className="flex items-center gap-x-4 gap-y-1.5 flex-wrap">
          {Array.from(
            standings.reduce((acc, row) => {
              if (!row.zoneLabel || !row.zoneType) return acc;
              const existing = acc.get(row.zoneLabel);
              if (!existing) {
                acc.set(row.zoneLabel, {
                  label: row.zoneLabel,
                  zoneType: row.zoneType,
                  min: row.rank,
                  max: row.rank,
                });
              } else {
                existing.min = Math.min(existing.min, row.rank);
                existing.max = Math.max(existing.max, row.rank);
              }
              return acc;
            }, new Map<string, { label: string; zoneType: ZoneType; min: number; max: number }>())
          ).map(([key, z]) => (
            <span key={key}>
              <strong className={`font-semibold font-mono tabular-nums ${getZoneRankClass(z.zoneType)}`}>
                {z.min === z.max ? `Pos. ${z.min}` : `Pos. ${z.min}–${z.max}`}
              </strong>{' '}
              {z.label}
            </span>
          ))}
          <span>PJ: Jugados · DIF: Diferencia · PTS: Puntos</span>
        </div>
      </div>
    </section>
  );
}
