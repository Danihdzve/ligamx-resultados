import { Award, Search, X } from 'lucide-react';
import { useState } from 'react';
import type { ScorerEntry } from '../types/ligamx.ts';
import { TeamLogo } from './TeamLogo.tsx';

interface TopScorersTableProps {
  leagueName: string;
  topScorers: ScorerEntry[];
  topAssists: ScorerEntry[];
  selectedTeamId: string | null;
  onSelectTeam: (teamId: string, teamName: string) => void;
  isLoading: boolean;
}

export function TopScorersTable({
  leagueName,
  topScorers,
  topAssists,
  selectedTeamId,
  onSelectTeam,
  isLoading,
}: TopScorersTableProps) {
  const [activeTab, setActiveTab] = useState<'goals' | 'assists'>('goals');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const sourceList = activeTab === 'goals' ? topScorers : topAssists;
  const normalizedQuery = query.trim().toLowerCase();

  const filteredList = normalizedQuery
    ? sourceList.filter(
        (entry) =>
          entry.name.toLowerCase().includes(normalizedQuery) ||
          entry.teamName.toLowerCase().includes(normalizedQuery) ||
          entry.teamAbbreviation.toLowerCase().includes(normalizedQuery)
      )
    : sourceList;

  const visibleRows = normalizedQuery || showAll ? filteredList : filteredList.slice(0, 10);

  return (
    <section
      id="tabla-goleo"
      aria-labelledby="goleo-heading"
      className="scroll-mt-4 bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-700 shrink-0" />
            <h2
              id="goleo-heading"
              className="font-[family-name:var(--font-display)] text-lg font-bold text-slate-900"
            >
              {activeTab === 'goals' ? 'Tabla de Goleo' : 'Líderes de Asistencias'}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {leagueName} · Haz clic en un club para filtrar sus partidos
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div
            role="tablist"
            aria-label="Categoría de estadísticas individuales"
            className="inline-flex p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'goals'}
              onClick={() => setActiveTab('goals')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'goals'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Goleadores
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'assists'}
              onClick={() => setActiveTab('assists')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'assists'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Asistencias
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar jugador o club..."
              aria-label="Buscar jugador o club en la tabla de goleo"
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
      </div>

      {isLoading ? (
        <div className="p-5 space-y-2.5 animate-pulse" aria-busy="true" aria-label="Cargando goleadores">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-9 bg-slate-100 rounded" />
          ))}
        </div>
      ) : sourceList.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            Tabla de goleo aún no disponible para este torneo
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Las estadísticas individuales aparecerán en cuanto inicien los encuentros oficiales.
          </p>
        </div>
      ) : filteredList.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-900">Sin resultados para "{query}"</p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-3 px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Mostrar todos los jugadores
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                  <th scope="col" className="py-2.5 pl-5 pr-2 w-10 text-center">
                    Pos
                  </th>
                  <th scope="col" className="py-2.5 px-2 min-w-[170px]">
                    Jugador
                  </th>
                  <th scope="col" className="py-2.5 px-2 min-w-[140px]">
                    Club
                  </th>
                  <th scope="col" className="py-2.5 px-2 text-right font-mono" title="Partidos jugados">
                    PJ
                  </th>
                  <th scope="col" className="py-2.5 px-2 text-right font-mono" title="Goles anotados">
                    G
                  </th>
                  <th scope="col" className="py-2.5 px-2 text-right font-mono" title="Asistencias">
                    A
                  </th>
                  <th
                    scope="col"
                    className="py-2.5 pl-2 pr-5 text-right font-mono hidden sm:table-cell"
                    title={
                      activeTab === 'goals'
                        ? 'Promedio de goles por partido'
                        : 'Promedio de asistencias por partido'
                    }
                  >
                    Prom.
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {visibleRows.map((entry) => {
                  const isTeamSelected = selectedTeamId === entry.teamId && entry.teamId !== '';
                  const statForAvg = activeTab === 'goals' ? entry.goals : entry.assists;
                  const average =
                    entry.appearances > 0 ? (statForAvg / entry.appearances).toFixed(2) : '0.00';

                  return (
                    <tr
                      key={`${activeTab}-${entry.playerId}-${entry.rank}`}
                      onClick={() => entry.teamId && onSelectTeam(entry.teamId, entry.teamName)}
                      className={`transition-colors ${
                        entry.teamId ? 'cursor-pointer' : ''
                      } ${
                        isTeamSelected
                          ? 'bg-emerald-50/70 hover:bg-emerald-50'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 pl-5 pr-2 text-center font-mono tabular-nums font-semibold">
                        <span className={entry.rank === 1 ? 'text-emerald-700' : 'text-slate-500'}>
                          {entry.rank}
                        </span>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-slate-900 truncate">
                            {entry.name}
                          </span>
                          {entry.jersey && (
                            <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                              #{entry.jersey}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <TeamLogo
                            src={entry.teamLogo}
                            name={entry.teamName}
                            abbreviation={entry.teamAbbreviation}
                            size="sm"
                          />
                          <span
                            className={`truncate ${
                              isTeamSelected ? 'font-semibold text-emerald-800' : 'text-slate-700'
                            }`}
                          >
                            {entry.teamName}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600">
                        {entry.appearances}
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right font-mono tabular-nums ${
                          activeTab === 'goals'
                            ? 'font-bold text-slate-900'
                            : 'text-slate-600'
                        }`}
                      >
                        {entry.goals}
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right font-mono tabular-nums ${
                          activeTab === 'assists'
                            ? 'font-bold text-slate-900'
                            : 'text-slate-600'
                        }`}
                      >
                        {entry.assists}
                      </td>
                      <td className="py-2.5 pl-2 pr-5 text-right font-mono tabular-nums text-slate-500 hidden sm:table-cell">
                        {average}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!normalizedQuery && filteredList.length > 10 && (
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-mono tabular-nums">
                Mostrando {visibleRows.length} de {filteredList.length} jugadores
              </span>
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer whitespace-nowrap"
              >
                {showAll ? 'Ver top 10' : `Ver top ${filteredList.length}`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
