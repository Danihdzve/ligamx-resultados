import { AlertCircle, Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdInfoModal } from './components/AdInfoModal.tsx';
import { AdSlot } from './components/AdSlot.tsx';
import { Header } from './components/Header.tsx';
import { LeagueHighlights } from './components/LeagueHighlights.tsx';
import { LeagueSeoSection } from './components/LeagueSeoSection.tsx';
import { LegalModal, type LegalSection } from './components/LegalModal.tsx';
import { LiguillaBracket } from './components/LiguillaBracket.tsx';
import { MatchDetailModal } from './components/MatchDetailModal.tsx';
import { MatchesPanel } from './components/MatchesPanel.tsx';
import { StandingsTable } from './components/StandingsTable.tsx';
import { TopScorersTable } from './components/TopScorersTable.tsx';
import { getSeoForPath } from './data/leagueSeo.ts';
import type {
  LeagueCode,
  LigaMxOverviewResponse,
  MatchItem,
  MatchState,
} from './types/ligamx.ts';

const AUTO_REFRESH_SECONDS = 30;
const ADSENSE_CLIENT_RAW = (
  import.meta.env.VITE_ADSENSE_CLIENT || 'ca-pub-2744211470252251'
).trim();
const VALID_ADSENSE_CLIENT = /^ca-pub-\d{10,20}$/.test(ADSENSE_CLIENT_RAW) ? ADSENSE_CLIENT_RAW : '';
const AD_SLOT_TOP = import.meta.env.VITE_AD_SLOT_TOP || '6844325421';
const AD_SLOT_SIDEBAR = import.meta.env.VITE_AD_SLOT_SIDEBAR || '6245559623';
const AD_SLOT_BOTTOM = import.meta.env.VITE_AD_SLOT_BOTTOM || '3544529618';

const LEAGUE_OPTIONS: {
  code: LeagueCode;
  label: string;
  country: string;
  slug: string;
}[] = [
  { code: 'uefa.champions', label: 'Champions League', country: 'Europa', slug: '/champions-league' },
  { code: 'esp.1', label: 'LaLiga', country: 'España', slug: '/laliga' },
  { code: 'eng.1', label: 'Premier League', country: 'Inglaterra', slug: '/premier-league' },
  { code: 'fra.1', label: 'Ligue 1', country: 'Francia', slug: '/ligue-1' },
  { code: 'ger.1', label: 'Bundesliga', country: 'Alemania', slug: '/bundesliga' },
  { code: 'mex.1', label: 'Liga MX', country: 'México', slug: '/liga-mx' },
];

function parseLeaguePath(pathname: string): LeagueCode {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  const matched = LEAGUE_OPTIONS.find((opt) => opt.slug === clean);
  return matched ? matched.code : 'uefa.champions';
}

function parseLegalPath(pathname: string): LegalSection | null {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/privacidad') return 'privacidad';
  if (clean === '/terminos') return 'terminos';
  if (clean === '/contacto') return 'contacto';
  return null;
}

function formatClockTime(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return '—';
  }
}

export default function App() {
  const [data, setData] = useState<LigaMxOverviewResponse | null>(null);
  const [selectedLeague, setSelectedLeague] = useState<LeagueCode>(() =>
    typeof window !== 'undefined' ? parseLeaguePath(window.location.pathname) : 'uefa.champions'
  );
  const [selectedDate, setSelectedDate] = useState<string>('recent');
  const [statusFilter, setStatusFilter] = useState<'all' | MatchState>('all');
  const [selectedTeam, setSelectedTeam] = useState<{ id: string; name: string } | null>(null);
  const [activeMatch, setActiveMatch] = useState<MatchItem | null>(null);
  const [adPlacementInfo, setAdPlacementInfo] = useState<string | null>(null);
  const [legalSection, setLegalSection] = useState<LegalSection | null>(() =>
    typeof window !== 'undefined' ? parseLegalPath(window.location.pathname) : null
  );

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [secondsLeft, setSecondsLeft] = useState<number>(AUTO_REFRESH_SECONDS);

  useEffect(() => {
    if (VALID_ADSENSE_CLIENT) {
      let adsMeta = document.querySelector<HTMLMetaElement>('meta[name="google-adsense-account"]');
      if (!adsMeta) {
        adsMeta = document.createElement('meta');
        adsMeta.name = 'google-adsense-account';
        document.head.appendChild(adsMeta);
      }
      adsMeta.content = VALID_ADSENSE_CLIENT;

      const scriptId = 'ligamx-adsense-script';
      if (!document.getElementById(scriptId)) {
        const script = document.createElement('script');
        script.id = scriptId;
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
          VALID_ADSENSE_CLIENT
        )}`;
        document.head.appendChild(script);
      }
    }

    const handlePopState = () => {
      setLegalSection(parseLegalPath(window.location.pathname));
      setSelectedLeague(parseLeaguePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const seo = getSeoForPath(window.location.pathname, selectedLeague);
    const canonicalUrl = window.location.origin + window.location.pathname;

    document.title = seo.title;

    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let meta = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attr, key);
        document.head.appendChild(meta);
      }
      meta.content = content;
    };

    upsertMeta('name', 'description', seo.description);
    upsertMeta('name', 'keywords', seo.keywords);
    upsertMeta('property', 'og:title', seo.title);
    upsertMeta('property', 'og:description', seo.description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('name', 'twitter:title', seo.title);
    upsertMeta('name', 'twitter:description', seo.description);

    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;
  }, [selectedLeague, legalSection]);

  const openLegalSection = (section: LegalSection) => {
    setLegalSection(section);
    const targetPath = `/${section}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  };

  const closeLegalSection = () => {
    setLegalSection(null);
    const currentOpt = LEAGUE_OPTIONS.find((opt) => opt.code === selectedLeague);
    const fallbackPath = currentOpt && selectedLeague !== 'uefa.champions' ? currentOpt.slug : '/';
    if (parseLegalPath(window.location.pathname) !== null) {
      window.history.pushState(null, '', fallbackPath);
    }
  };

  const handleSelectLeague = (code: LeagueCode) => {
    if (code === selectedLeague) return;
    setSelectedLeague(code);
    setSelectedDate('recent');
    setStatusFilter('all');
    setSelectedTeam(null);
    setActiveMatch(null);
    const targetOpt = LEAGUE_OPTIONS.find((opt) => opt.code === code);
    const targetPath = targetOpt ? (code === 'uefa.champions' ? '/' : targetOpt.slug) : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  };

  const fetchOverview = useCallback(
    async (leagueCode: LeagueCode, dateKey: string, background = false) => {
      if (background) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      try {
        const res = await fetch(
          `/api/ligamx/overview?league=${encodeURIComponent(leagueCode)}&date=${encodeURIComponent(
            dateKey
          )}`
        );
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || 'Error al consultar la API deportiva.');
        }
        const payload: LigaMxOverviewResponse = await res.json();
        setData(payload);
        setError(null);
        setSecondsLeft(AUTO_REFRESH_SECONDS);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'No fue posible actualizar los resultados de la liga.'
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    const isSameLeague = data?.league.code === selectedLeague;
    fetchOverview(selectedLeague, selectedDate, isSameLeague);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLeague, selectedDate, fetchOverview]);

  useEffect(() => {
    if (!autoRefresh) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          fetchOverview(selectedLeague, selectedDate, true);
          return AUTO_REFRESH_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [autoRefresh, selectedLeague, selectedDate, fetchOverview]);

  const handleToggleTeam = (teamId: string, teamName: string) => {
    setSelectedTeam((prev) => (prev?.id === teamId ? null : { id: teamId, name: teamName }));
  };

  const activeLeagueOption =
    LEAGUE_OPTIONS.find((opt) => opt.code === selectedLeague) || LEAGUE_OPTIONS[0];
  const isLeagueSwitching = isLoading && data?.league.code !== selectedLeague;
  const matches = isLeagueSwitching ? [] : data?.matches || [];
  const standings = isLeagueSwitching ? [] : data?.standings || [];
  const topScorers = isLeagueSwitching ? [] : data?.topScorers || [];
  const topAssists = isLeagueSwitching ? [] : data?.topAssists || [];
  const hasSeriesSection = matches.some((m) => m.series !== null);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F7F8FA] text-slate-900">
      <Header
        isRefreshing={isRefreshing || isLoading}
        onRefresh={() => fetchOverview(selectedLeague, selectedDate, true)}
        hasSeriesSection={hasSeriesSection}
      />

      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* League Selector Bar */}
        <nav
          aria-label="Seleccionar liga de fútbol"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {LEAGUE_OPTIONS.map((opt) => {
            const active = selectedLeague === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectLeague(opt.code)}
                className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                  active
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`ml-1.5 text-[11px] ${
                    active ? 'text-emerald-100' : 'text-slate-400'
                  }`}
                >
                  {opt.country}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Tournament Title & Live Polling Toolbar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {isLeagueSwitching
                ? activeLeagueOption.label
                : data?.league.name || activeLeagueOption.label}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {!isLeagueSwitching && data
                ? [
                    data.league.country,
                    data.league.seasonDisplay,
                    data.league.stageLabel &&
                    data.league.stageLabel !== data.league.seasonDisplay
                      ? data.league.stageLabel
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : `${activeLeagueOption.country} · Cargando información oficial de la temporada`}
            </p>
          </div>

          <div className="flex items-center gap-4 flex-wrap text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              Actualizado: {formatClockTime(data?.fetchedAt || null)}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              |
            </span>
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {autoRefresh ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-emerald-700" />
                  <span className="font-mono tabular-nums">
                    Auto-actualización ({secondsLeft}s)
                  </span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-slate-500" />
                  <span>Auto-actualización pausada</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Quick-Jump Navigation (visible on phones/small viewports) */}
        <nav
          aria-label="Accesos rápidos de sección"
          className="md:hidden flex items-center gap-2 overflow-x-auto pb-0.5"
        >
          <a
            href="#resultados"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 active:bg-emerald-50 active:text-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Resultados
          </a>
          <a
            href="#tabla-general"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('tabla-general')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 active:bg-emerald-50 active:text-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Tabla General
          </a>
          <a
            href="#tabla-goleo"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('tabla-goleo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 active:bg-emerald-50 active:text-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Goleadores
          </a>
          {hasSeriesSection && (
            <a
              href="#liguilla"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('liguilla')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 active:bg-emerald-50 active:text-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Liguilla
            </a>
          )}
        </nav>

        {error && (
          <div
            role="alert"
            className="px-4 py-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-4 text-sm text-rose-900"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="truncate">{error}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchOverview(selectedLeague, selectedDate, data !== null)}
              className="px-3 py-1.5 text-xs font-semibold text-rose-900 bg-white border border-rose-200 hover:bg-rose-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* Top Live League Snapshot Strip */}
        <LeagueHighlights
          standings={standings}
          matches={matches}
          topScorers={topScorers}
          isLoading={isLoading && (!data || isLeagueSwitching)}
          onSelectTeam={handleToggleTeam}
          onSelectMatch={setActiveMatch}
          onFilterLive={() => {
            setStatusFilter('in');
            document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          onViewTopScorers={() => {
            document.getElementById('tabla-goleo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />

        {/* Liguilla Series Overview (rendered when knockout ties exist) */}
        <LiguillaBracket matches={matches} onSelectMatch={setActiveMatch} />

        {/* Intermediate Leaderboard Ad Slot (compact horizontal; auto-collapses when unfilled) */}
        <AdSlot
          variant="leaderboard"
          placementLabel="Banner superior intermedio"
          slotId={AD_SLOT_TOP}
          onOpenSponsorInfo={setAdPlacementInfo}
        />

        {/* Main 2-Column Sports Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-6">
            <MatchesPanel
              matches={matches}
              calendarDates={isLeagueSwitching ? [] : data?.calendarDates || []}
              selectedDate={selectedDate}
              onSelectDate={(dk) => {
                setSelectedDate(dk);
              }}
              statusFilter={statusFilter}
              onChangeStatusFilter={setStatusFilter}
              selectedTeamId={selectedTeam?.id || null}
              selectedTeamName={selectedTeam?.name || null}
              onClearTeamFilter={() => setSelectedTeam(null)}
              onSelectMatch={setActiveMatch}
              isLoading={isLoading && (!data || isLeagueSwitching)}
            />

            <AdSlot
              variant="rectangle"
              placementLabel="Bloque lateral bajo partidos"
              slotId={AD_SLOT_SIDEBAR}
              onOpenSponsorInfo={setAdPlacementInfo}
            />
          </div>

          <div className="lg:col-span-7">
            <StandingsTable
              standings={standings}
              title={
                isLeagueSwitching
                  ? 'Cargando clasificación...'
                  : data?.standingsTitle || 'Tabla General'
              }
              selectedTeamId={selectedTeam?.id || null}
              onSelectTeam={handleToggleTeam}
              isLoading={isLoading && (!data || isLeagueSwitching)}
            />
          </div>
        </div>

        {/* Top Scorers & Assists Table */}
        <TopScorersTable
          leagueName={
            isLeagueSwitching
              ? activeLeagueOption.label
              : data?.league.name || activeLeagueOption.label
          }
          topScorers={topScorers}
          topAssists={topAssists}
          selectedTeamId={selectedTeam?.id || null}
          onSelectTeam={handleToggleTeam}
          isLoading={isLoading && (!data || isLeagueSwitching)}
        />

        {/* Editorial SEO Overview per League */}
        <LeagueSeoSection leagueCode={selectedLeague} />

        {/* Bottom Leaderboard Ad Slot */}
        <AdSlot
          variant="leaderboard"
          placementLabel="Banner inferior"
          slotId={AD_SLOT_BOTTOM}
          onOpenSponsorInfo={setAdPlacementInfo}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-10">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Resultados Fútbol · Champions League, LaLiga, Premier League, Ligue 1, Bundesliga y Liga MX en vivo
          </span>
          <nav aria-label="Enlaces legales" className="flex items-center gap-4 flex-wrap">
            <a
              href="/privacidad"
              onClick={(e) => {
                e.preventDefault();
                openLegalSection('privacidad');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              Política de Privacidad
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/terminos"
              onClick={(e) => {
                e.preventDefault();
                openLegalSection('terminos');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              Términos de uso
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/contacto"
              onClick={(e) => {
                e.preventDefault();
                openLegalSection('contacto');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              Contacto
            </a>
          </nav>
        </div>
      </footer>

      <MatchDetailModal
        match={activeMatch}
        leagueCode={selectedLeague}
        onClose={() => setActiveMatch(null)}
      />
      <AdInfoModal placement={adPlacementInfo} onClose={() => setAdPlacementInfo(null)} />
      <LegalModal
        section={legalSection}
        onChangeSection={openLegalSection}
        onClose={closeLegalSection}
      />
    </div>
  );
}
