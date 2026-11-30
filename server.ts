import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  CalendarDateOption,
  KeyEventItem,
  LeagueCode,
  LeagueMeta,
  LigaMxOverviewResponse,
  MatchDetailResponse,
  MatchItem,
  MatchState,
  ScorerEntry,
  StandingEntry,
  StatComparisonItem,
  TeamInfo,
  ZoneType,
} from './src/types/ligamx.ts';
import { getSeoForPath } from './src/data/leagueSeo.ts';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ESPN_BASE = 'https://site.api.espn.com/apis';
const PORT = Number(process.env.PORT) || 3000;

interface LeagueDefinition {
  code: LeagueCode;
  name: string;
  country: string;
}

const LEAGUES: Record<LeagueCode, LeagueDefinition> = {
  'uefa.champions': { code: 'uefa.champions', name: 'Champions League', country: 'Europa' },
  'esp.1': { code: 'esp.1', name: 'LaLiga', country: 'España' },
  'eng.1': { code: 'eng.1', name: 'Premier League', country: 'Inglaterra' },
  'fra.1': { code: 'fra.1', name: 'Ligue 1', country: 'Francia' },
  'ger.1': { code: 'ger.1', name: 'Bundesliga', country: 'Alemania' },
  'mex.1': { code: 'mex.1', name: 'Liga BBVA MX', country: 'México' },
};

function parseLeagueCode(raw: unknown): LeagueCode | null {
  if (typeof raw !== 'string' || !raw.trim()) return 'uefa.champions';
  const code = raw.trim().toLowerCase();
  if (code in LEAGUES) return code as LeagueCode;
  return null;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached<T>(key: string, data: T, ttlMs: number): void {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

async function fetchJson(url: string): Promise<any> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'LigaMX-Centro/1.0',
      },
    });
    if (!res.ok) {
      throw new Error(`Sports API returned status ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

function translateStage(raw: string): string {
  if (!raw) return 'Torneo Regular';
  const text = raw
    .replace(/League Phase/gi, 'Fase de Liga')
    .replace(/Knockout Round Playoffs/gi, 'Playoffs Eliminatorios')
    .replace(/Round of 16|Rd of 16/gi, 'Octavos de Final')
    .replace(/Apertura/gi, 'Apertura')
    .replace(/Clausura/gi, 'Clausura')
    .replace(/Quarterfinals/gi, 'Cuartos de Final')
    .replace(/Semifinals/gi, 'Semifinales')
    .replace(/Final/gi, 'Final')
    .replace(/Play-In/gi, 'Play-In')
    .replace(/Regular Season/gi, 'Fase Regular');
  return text;
}

function translateLeg(raw: string): string {
  if (!raw) return '';
  if (/1st Leg/i.test(raw)) return 'Ida';
  if (/2nd Leg/i.test(raw)) return 'Vuelta';
  return raw;
}

function translateStatus(state: MatchState, statusName: string, detail: string, shortDetail: string): string {
  if (state === 'in') {
    if (statusName === 'STATUS_HALFTIME' || /halftime|ht/i.test(shortDetail)) return 'Medio tiempo';
    return 'En vivo';
  }
  if (state === 'post') {
    if (/pen/i.test(shortDetail) || /pen/i.test(detail)) return 'Final (Pen.)';
    if (/aet|extra/i.test(shortDetail)) return 'Final (T.E.)';
    if (/postponed/i.test(statusName)) return 'Pospuesto';
    if (/canceled/i.test(statusName)) return 'Cancelado';
    return 'Finalizado';
  }
  if (/postponed/i.test(statusName)) return 'Pospuesto';
  if (/delayed/i.test(statusName)) return 'Retrasado';
  return 'Programado';
}

function formatDateKeyFromIso(iso: string): string {
  // ESPN calendar entries look like "2026-11-29T08:00Z" (aligned to America/Mexico_City day)
  // Using UTC date portion matches ESPN's calendar indexing.
  return iso.slice(0, 10).replace(/-/g, '');
}

function parseTeamFromCompetitor(comp: any, seriesCompetitors?: any[]): TeamInfo {
  const team = comp?.team || {};
  const seriesEntry = Array.isArray(seriesCompetitors)
    ? seriesCompetitors.find((s: any) => String(s.id) === String(comp.id))
    : undefined;

  const logo =
    team.logo ||
    (Array.isArray(team.logos) && team.logos[0]?.href) ||
    null;

  return {
    id: String(comp?.id || team.id || ''),
    name: team.displayName || team.name || 'Equipo',
    shortName: team.shortDisplayName || team.name || team.displayName || 'Equipo',
    abbreviation: team.abbreviation || 'EQP',
    logo,
    score: comp?.score !== undefined && comp?.score !== null ? String(comp.score) : '0',
    winner: Boolean(comp?.winner),
    form: typeof comp?.form === 'string' ? comp.form : undefined,
    aggregateScore:
      seriesEntry && typeof seriesEntry.aggregateScore === 'number'
        ? seriesEntry.aggregateScore
        : undefined,
  };
}

function normalizeEvent(ev: any, calendarDateFallback = ''): MatchItem | null {
  const comp = ev?.competitions?.[0];
  if (!comp || !Array.isArray(comp.competitors) || comp.competitors.length < 2) {
    return null;
  }

  const homeComp = comp.competitors.find((c: any) => c.homeAway === 'home') || comp.competitors[0];
  const awayComp = comp.competitors.find((c: any) => c.homeAway === 'away') || comp.competitors[1];

  const statusType = comp.status?.type || {};
  const rawState = statusType.state;
  const state: MatchState = rawState === 'in' ? 'in' : rawState === 'post' ? 'post' : 'pre';
  const statusName = String(statusType.name || '');

  const seriesCompetitors = comp.series?.competitors;
  const home = parseTeamFromCompetitor(homeComp, seriesCompetitors);
  const away = parseTeamFromCompetitor(awayComp, seriesCompetitors);

  const noteHeadline = comp.notes?.[0]?.headline || comp.notes?.[0]?.text || '';
  const series = comp.series
    ? {
        title: translateStage(comp.series.title || ''),
        legDisplay: translateLeg(comp.leg?.displayValue || ''),
        completed: Boolean(comp.series.completed),
        note: translateSeriesNote(noteHeadline, home, away),
      }
    : null;

  const venue = comp.venue?.fullName
    ? {
        name: comp.venue.fullName,
        city: comp.venue.address?.city || '',
      }
    : null;

  const isoDate = String(ev.date || comp.date || '');
  const calendarDate = calendarDateFallback || (isoDate ? formatDateKeyFromIso(isoDate) : '');

  return {
    id: String(ev.id),
    date: isoDate,
    calendarDate,
    name: ev.name || `${away.shortName} vs ${home.shortName}`,
    shortName: ev.shortName || `${away.abbreviation} @ ${home.abbreviation}`,
    state,
    statusName,
    statusLabel: translateStatus(
      state,
      statusName,
      String(statusType.detail || ''),
      String(statusType.shortDetail || '')
    ),
    clock: String(comp.status?.displayClock || statusType.shortDetail || ''),
    venue,
    home,
    away,
    series,
  };
}

function translateSeriesNote(note: string, home: TeamInfo, away: TeamInfo): string {
  if (!note) return '';
  if (typeof home.aggregateScore === 'number' && typeof away.aggregateScore === 'number') {
    const aggDiff = home.aggregateScore - away.aggregateScore;
    if (aggDiff === 0) {
      return `Global empatado ${home.aggregateScore}-${away.aggregateScore}`;
    }
    const leader = aggDiff > 0 ? home.shortName : away.shortName;
    const high = Math.max(home.aggregateScore, away.aggregateScore);
    const low = Math.min(home.aggregateScore, away.aggregateScore);
    return `${leader} lidera ${high}-${low} en el global`;
  }
  return note
    .replace(/1st Leg/gi, 'Ida')
    .replace(/2nd Leg/gi, 'Vuelta')
    .replace(/on aggregate/gi, 'en el global')
    .replace(/lead/gi, 'lidera')
    .replace(/tied/gi, 'empatado');
}

function extractStatValue(stats: any[], names: string[]): number {
  for (const name of names) {
    const found = stats.find((s: any) => s.name === name);
    if (found && typeof found.value === 'number') {
      return found.value;
    }
  }
  return 0;
}

function mapStandingZone(noteDesc: string): {
  zoneLabel: string | null;
  zoneType: ZoneType;
  isPlayoffZone: boolean;
} {
  const lower = noteDesc.toLowerCase();
  if (!lower) {
    return { zoneLabel: null, zoneType: null, isPlayoffZone: false };
  }
  if (/qualifies for round of 16/i.test(lower)) {
    return { zoneLabel: 'Octavos de Final', zoneType: 'ucl', isPlayoffZone: true };
  }
  if (/knockout phase playoffs\s*-\s*seeded/i.test(lower)) {
    return { zoneLabel: 'Playoff (Cabeza)', zoneType: 'uel', isPlayoffZone: true };
  }
  if (/knockout phase playoffs\s*-\s*unseeded/i.test(lower)) {
    return { zoneLabel: 'Playoff', zoneType: 'uecl', isPlayoffZone: false };
  }
  if (/eliminated/i.test(lower)) {
    return { zoneLabel: 'Eliminado', zoneType: 'relegation', isPlayoffZone: false };
  }
  if (/playoff|liguilla|quarter/i.test(lower) && !/relegation/i.test(lower)) {
    return { zoneLabel: 'Liguilla', zoneType: 'playoff', isPlayoffZone: true };
  }
  if (/champions league/i.test(lower)) {
    return {
      zoneLabel: /qualifying/i.test(lower) ? 'Previa Champions' : 'Champions League',
      zoneType: 'ucl',
      isPlayoffZone: true,
    };
  }
  if (/europa league/i.test(lower)) {
    return { zoneLabel: 'Europa League', zoneType: 'uel', isPlayoffZone: true };
  }
  if (/conference league/i.test(lower)) {
    return { zoneLabel: 'Conference League', zoneType: 'uecl', isPlayoffZone: false };
  }
  if (/relegation playoff/i.test(lower)) {
    return { zoneLabel: 'Promoción', zoneType: 'relegation-playoff', isPlayoffZone: false };
  }
  if (/relegation/i.test(lower)) {
    return { zoneLabel: 'Descenso', zoneType: 'relegation', isPlayoffZone: false };
  }
  return { zoneLabel: null, zoneType: null, isPlayoffZone: false };
}

function normalizeStandings(raw: any, leagueDef: LeagueDefinition): {
  standings: StandingEntry[];
  standingsTitle: string;
  seasonDisplay: string;
} {
  const child = raw?.children?.[0];
  const entries = child?.standings?.entries || [];
  const rawTitle = child?.name ? String(child.name) : '';
  const standingsTitle =
    rawTitle && !/standings/i.test(rawTitle)
      ? translateStage(rawTitle)
      : `Tabla General · ${leagueDef.name}`;
  const seasonDisplay = child?.standings?.seasonDisplayName || raw?.name || leagueDef.name;

  const standings: StandingEntry[] = entries.map((entry: any, idx: number) => {
    const team = entry.team || {};
    const stats = Array.isArray(entry.stats) ? entry.stats : [];
    const rank = extractStatValue(stats, ['rank']) || idx + 1;
    const noteDesc = entry.note?.description ? String(entry.note.description) : '';
    const zone = mapStandingZone(noteDesc);

    return {
      rank,
      teamId: String(team.id || ''),
      name: team.displayName || team.name || 'Equipo',
      abbreviation: team.abbreviation || 'EQP',
      logo: Array.isArray(team.logos) && team.logos[0]?.href ? team.logos[0].href : null,
      gamesPlayed: extractStatValue(stats, ['gamesPlayed']),
      wins: extractStatValue(stats, ['wins']),
      draws: extractStatValue(stats, ['ties']),
      losses: extractStatValue(stats, ['losses']),
      goalsFor: extractStatValue(stats, ['pointsFor']),
      goalsAgainst: extractStatValue(stats, ['pointsAgainst']),
      goalDifference: extractStatValue(stats, ['pointDifferential']),
      points: extractStatValue(stats, ['points']),
      zoneLabel: zone.zoneLabel,
      zoneType: zone.zoneType,
      isPlayoffZone: zone.isPlayoffZone,
    };
  });

  standings.sort((a, b) => a.rank - b.rank);
  return { standings, standingsTitle, seasonDisplay };
}

function normalizeLeaderCategory(rawStats: any, categoryName: 'goalsLeaders' | 'assistsLeaders'): ScorerEntry[] {
  const categories = Array.isArray(rawStats?.stats) ? rawStats.stats : [];
  const category = categories.find((c: any) => c?.name === categoryName);
  const leaders = Array.isArray(category?.leaders) ? category.leaders : [];

  return leaders.slice(0, 15).map((item: any, idx: number) => {
    const athlete = item?.athlete || {};
    const team = athlete.team || item?.team || {};
    const stats = Array.isArray(athlete.statistics) ? athlete.statistics : [];

    const appearances = extractStatValue(stats, ['appearances']);
    const rawGoals = extractStatValue(stats, ['totalGoals']);
    const rawAssists = extractStatValue(stats, ['goalAssists']);
    const fallbackVal = typeof item?.value === 'number' ? item.value : 0;

    return {
      rank: idx + 1,
      playerId: String(athlete.id || `${idx}`),
      name: String(athlete.displayName || athlete.shortName || 'Jugador'),
      jersey: athlete.jersey ? String(athlete.jersey) : null,
      teamId: String(team.id || ''),
      teamName: String(team.name || team.displayName || 'Equipo'),
      teamAbbreviation: String(team.abbreviation || 'EQP'),
      teamLogo: Array.isArray(team.logos) && team.logos[0]?.href ? String(team.logos[0].href) : null,
      appearances,
      goals: categoryName === 'goalsLeaders' && rawGoals === 0 ? fallbackVal : rawGoals,
      assists: categoryName === 'assistsLeaders' && rawAssists === 0 ? fallbackVal : rawAssists,
    };
  });
}

function translateKeyEventType(rawType: string, text: string): {
  type: KeyEventItem['type'];
  label: string;
} {
  const lower = `${rawType} ${text}`.toLowerCase();
  if (lower.includes('goal') || lower.includes('penalty - scored')) {
    return { type: 'goal', label: 'Gol' };
  }
  if (lower.includes('yellow')) {
    return { type: 'yellow-card', label: 'Tarjeta amarilla' };
  }
  if (lower.includes('red')) {
    return { type: 'red-card', label: 'Tarjeta roja' };
  }
  if (lower.includes('substitution')) {
    return { type: 'substitution', label: 'Cambio' };
  }
  if (lower.includes('var')) {
    return { type: 'var', label: 'VAR' };
  }
  return { type: 'other', label: 'Incidencia' };
}

const STAT_LABEL_MAP: Record<string, string> = {
  possessionPct: 'Posesión (%)',
  totalShots: 'Remates totales',
  shotsOnTarget: 'Remates al arco',
  wonCorners: 'Tiros de esquina',
  foulsCommitted: 'Faltas cometidas',
  yellowCards: 'Tarjetas amarillas',
  redCards: 'Tarjetas rojas',
  offsides: 'Fueras de lugar',
  saves: 'Atajadas',
  accuratePasses: 'Pases completados',
};

const STAT_ORDER = [
  'possessionPct',
  'totalShots',
  'shotsOnTarget',
  'wonCorners',
  'foulsCommitted',
  'accuratePasses',
  'saves',
  'offsides',
  'yellowCards',
  'redCards',
];

async function getOverviewData(
  leagueCode: LeagueCode,
  requestedDate: string
): Promise<LigaMxOverviewResponse> {
  const cacheKey = `overview:${leagueCode}:${requestedDate}`;
  const cached = getCached<LigaMxOverviewResponse>(cacheKey);
  if (cached) return cached;

  const leagueDef = LEAGUES[leagueCode];

  const [baseScoreboard, rawStandings, rawStatisticsResult] = await Promise.all([
    fetchJson(`${ESPN_BASE}/site/v2/sports/soccer/${leagueCode}/scoreboard`),
    fetchJson(`${ESPN_BASE}/v2/sports/soccer/${leagueCode}/standings`),
    fetchJson(`${ESPN_BASE}/site/v2/sports/soccer/${leagueCode}/statistics`).catch(() => null),
  ]);

  const rawLeague = baseScoreboard?.leagues?.[0] || {};
  const rawCalendar: string[] = Array.isArray(rawLeague.calendar)
    ? rawLeague.calendar.filter((item: unknown): item is string => typeof item === 'string')
    : [];

  let calendarDates: CalendarDateOption[] = rawCalendar
    .map((iso) => ({
      dateKey: formatDateKeyFromIso(iso),
      isoDate: iso,
    }))
    .filter((d, index, arr) => arr.findIndex((x) => x.dateKey === d.dateKey) === index);

  const league: LeagueMeta = {
    code: leagueCode,
    name: leagueDef.name,
    country: leagueDef.country,
    seasonDisplay: rawLeague.season?.displayName || leagueDef.name,
    stageLabel: translateStage(rawLeague.season?.type?.name || 'Temporada Regular'),
    logo: rawLeague.logos?.[0]?.href || null,
  };

  const { standings, standingsTitle } = normalizeStandings(rawStandings, leagueDef);
  const topScorers = rawStatisticsResult
    ? normalizeLeaderCategory(rawStatisticsResult, 'goalsLeaders')
    : [];
  const topAssists = rawStatisticsResult
    ? normalizeLeaderCategory(rawStatisticsResult, 'assistsLeaders')
    : [];

  let matches: MatchItem[] = [];

  if (requestedDate === 'recent') {
    const seenIds = new Set<string>();
    const addEvents = (events: any[], dateKey = '') => {
      for (const ev of events || []) {
        const item = normalizeEvent(ev, dateKey);
        if (item && !seenIds.has(item.id)) {
          seenIds.add(item.id);
          matches.push(item);
        }
      }
    };

    addEvents(baseScoreboard?.events || []);

    let recentDateKeys: string[] = [];
    if (calendarDates.length > 0) {
      // Select match dates around today so full-season European calendars show this week's matches
      const nowCutoff = Date.now() + 36 * 3600_000;
      const pastOrToday = calendarDates.filter((c) => new Date(c.isoDate).getTime() <= nowCutoff);
      const upcoming = calendarDates.filter((c) => new Date(c.isoDate).getTime() > nowCutoff);
      recentDateKeys = [
        ...pastOrToday.slice(-5).map((c) => c.dateKey),
        ...upcoming.slice(0, 2).map((c) => c.dateKey),
      ];
    } else {
      // Tournaments with list-based calendars (e.g. Champions League) expose surrounding Tue/Wed days via anchor dates
      const anchorIso = baseScoreboard?.events?.[0]?.date || new Date().toISOString();
      const anchorMs = new Date(anchorIso).getTime();
      const probeOffsets = [-2, -1, 1, 2];
      const probeSet = new Set<string>();
      for (const offset of probeOffsets) {
        const d = new Date(anchorMs + offset * 86400_000);
        probeSet.add(d.toISOString().slice(0, 10).replace(/-/g, ''));
      }
      probeSet.add(new Date().toISOString().slice(0, 10).replace(/-/g, ''));
      recentDateKeys = Array.from(probeSet);
    }

    const extraResponses = await Promise.allSettled(
      recentDateKeys.map((dk) =>
        fetchJson(`${ESPN_BASE}/site/v2/sports/soccer/${leagueCode}/scoreboard?dates=${dk}`).then(
          (res) => ({
            dk,
            events: res?.events || [],
          })
        )
      )
    );

    for (const result of extraResponses) {
      if (result.status === 'fulfilled') {
        addEvents(result.value.events, result.value.dk);
      }
    }

    if (calendarDates.length === 0 && matches.length > 0) {
      const seenDates = new Set<string>();
      calendarDates = matches
        .map((m) => ({ dateKey: m.calendarDate, isoDate: m.date }))
        .filter((d) => {
          if (!d.dateKey || seenDates.has(d.dateKey)) return false;
          seenDates.add(d.dateKey);
          return true;
        })
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    }

    matches.sort((a, b) => {
      const order: Record<MatchState, number> = { in: 0, pre: 1, post: 2 };
      if (order[a.state] !== order[b.state]) {
        return order[a.state] - order[b.state];
      }
      if (a.state === 'pre') {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  } else {
    const sb = await fetchJson(
      `${ESPN_BASE}/site/v2/sports/soccer/${leagueCode}/scoreboard?dates=${requestedDate}`
    );
    const seenIds = new Set<string>();
    for (const ev of sb?.events || []) {
      const item = normalizeEvent(ev, requestedDate);
      if (item && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        matches.push(item);
      }
    }
    matches.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    if (calendarDates.length === 0) {
      const recentCached = getCached<LigaMxOverviewResponse>(`overview:${leagueCode}:recent`);
      if (recentCached?.calendarDates?.length) {
        calendarDates = recentCached.calendarDates;
      } else {
        const isoFromKey = `${requestedDate.slice(0, 4)}-${requestedDate.slice(4, 6)}-${requestedDate.slice(6, 8)}T12:00:00Z`;
        calendarDates = [{ dateKey: requestedDate, isoDate: matches[0]?.date || isoFromKey }];
      }
    }
  }

  const payload: LigaMxOverviewResponse = {
    league,
    standings,
    standingsTitle,
    topScorers,
    topAssists,
    matches,
    calendarDates,
    selectedDate: requestedDate,
    fetchedAt: new Date().toISOString(),
  };

  const hasLive = matches.some((m) => m.state === 'in');
  setCached(cacheKey, payload, hasLive ? 10_000 : 20_000);
  return payload;
}

async function getMatchDetailData(
  leagueCode: LeagueCode,
  eventId: string
): Promise<MatchDetailResponse> {
  const cacheKey = `match:${leagueCode}:${eventId}`;
  const cached = getCached<MatchDetailResponse>(cacheKey);
  if (cached) return cached;

  const raw = await fetchJson(
    `${ESPN_BASE}/site/v2/sports/soccer/${leagueCode}/summary?event=${eventId}`
  );

  const comp = raw?.header?.competitions?.[0];
  if (!comp || !Array.isArray(comp.competitors) || comp.competitors.length < 2) {
    throw new Error('Match details unavailable');
  }

  const homeComp = comp.competitors.find((c: any) => c.homeAway === 'home') || comp.competitors[0];
  const awayComp = comp.competitors.find((c: any) => c.homeAway === 'away') || comp.competitors[1];

  const statusType = comp.status?.type || {};
  const rawState = statusType.state;
  const state: MatchState = rawState === 'in' ? 'in' : rawState === 'post' ? 'post' : 'pre';
  const statusName = String(statusType.name || '');

  const home = parseTeamFromCompetitor(homeComp, comp.series?.competitors);
  const away = parseTeamFromCompetitor(awayComp, comp.series?.competitors);

  const rawVenue = raw?.gameInfo?.venue || comp.venue;
  const venue = rawVenue?.fullName
    ? {
        name: rawVenue.fullName,
        city: rawVenue.address?.city || '',
      }
    : null;

  const noteHeadline = comp.notes?.[0]?.headline || comp.notes?.[0]?.text || '';
  const series = comp.series
    ? {
        title: translateStage(comp.series.title || ''),
        legDisplay: translateLeg(comp.leg?.displayValue || ''),
        completed: Boolean(comp.series.completed),
        note: translateSeriesNote(noteHeadline, home, away),
      }
    : null;

  const rawEvents: any[] = Array.isArray(raw?.keyEvents) ? raw.keyEvents : [];
  const keyEvents: KeyEventItem[] = rawEvents
    .map((ev) => {
      const rawType = String(ev?.type?.type || ev?.type?.text || '');
      const text = String(ev?.text || ev?.shortText || '');
      const translated = translateKeyEventType(rawType, text);
      return {
        id: String(ev.id || `${ev.clock?.value}-${Math.random()}`),
        clock: String(ev.clock?.displayValue || ''),
        period: Number(ev.period?.number || 1),
        type: translated.type,
        typeLabel: translated.label,
        text,
        teamId: String(ev.team?.id || ''),
        teamName: String(ev.team?.displayName || ''),
        participants: Array.isArray(ev.participants)
          ? ev.participants.map((p: any) => p?.athlete?.displayName).filter(Boolean)
          : [],
        isScoringPlay: Boolean(ev.scoringPlay),
      };
    })
    .filter((ev) => ev.type !== 'other' || ev.isScoringPlay);

  const boxTeams: any[] = Array.isArray(raw?.boxscore?.teams) ? raw.boxscore.teams : [];
  const homeBox = boxTeams.find((t) => String(t.team?.id) === home.id);
  const awayBox = boxTeams.find((t) => String(t.team?.id) === away.id);

  const stats: StatComparisonItem[] = [];
  if (homeBox?.statistics && awayBox?.statistics) {
    for (const key of STAT_ORDER) {
      const hStat = homeBox.statistics.find((s: any) => s.name === key);
      const aStat = awayBox.statistics.find((s: any) => s.name === key);
      if (hStat && aStat) {
        const homeNumeric = parseFloat(String(hStat.displayValue)) || 0;
        const awayNumeric = parseFloat(String(aStat.displayValue)) || 0;
        stats.push({
          key,
          label: STAT_LABEL_MAP[key] || hStat.label || key,
          homeValue: key === 'possessionPct' ? `${hStat.displayValue}%` : String(hStat.displayValue),
          awayValue: key === 'possessionPct' ? `${aStat.displayValue}%` : String(aStat.displayValue),
          homeNumeric,
          awayNumeric,
        });
      }
    }
  }

  const attendance =
    typeof raw?.gameInfo?.attendance === 'number' && raw.gameInfo.attendance > 0
      ? raw.gameInfo.attendance
      : null;

  const detail: MatchDetailResponse = {
    id: String(eventId),
    leagueCode,
    date: String(comp.date || ''),
    state,
    statusLabel: translateStatus(
      state,
      statusName,
      String(statusType.detail || ''),
      String(statusType.shortDetail || '')
    ),
    clock: String(comp.status?.displayClock || statusType.shortDetail || ''),
    venue,
    attendance,
    home,
    away,
    series,
    keyEvents,
    stats,
    fetchedAt: new Date().toISOString(),
  };

  setCached(cacheKey, detail, state === 'in' ? 10_000 : 30_000);
  return detail;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/ligamx/overview', async (req, res) => {
    const leagueCode = parseLeagueCode(req.query.league);
    if (!leagueCode) {
      res.status(400).json({ error: 'Liga no soportada.' });
      return;
    }

    const rawDate = typeof req.query.date === 'string' ? req.query.date.trim() : 'recent';
    if (rawDate !== 'recent' && !/^\d{8}$/.test(rawDate)) {
      res.status(400).json({ error: 'Formato de fecha inválido. Usa YYYYMMDD o "recent".' });
      return;
    }

    try {
      const data = await getOverviewData(leagueCode, rawDate);
      res.setHeader('Cache-Control', 'no-store');
      res.json(data);
    } catch (error) {
      console.error('Error fetching league overview:', error);
      res.status(502).json({
        error: 'No se pudo conectar con la API deportiva en este momento. Intenta nuevamente.',
      });
    }
  });

  app.get('/api/ligamx/match/:eventId', async (req, res) => {
    const leagueCode = parseLeagueCode(req.query.league);
    if (!leagueCode) {
      res.status(400).json({ error: 'Liga no soportada.' });
      return;
    }

    const eventId = String(req.params.eventId || '').trim();
    if (!/^\d{4,15}$/.test(eventId)) {
      res.status(400).json({ error: 'Identificador de partido inválido.' });
      return;
    }

    try {
      const data = await getMatchDetailData(leagueCode, eventId);
      res.setHeader('Cache-Control', 'no-store');
      res.json(data);
    } catch (error) {
      console.error('Error fetching match detail:', error);
      res.status(502).json({
        error: 'No se pudo obtener el detalle del partido.',
      });
    }
  });

  const resolvePublicOrigin = (req: express.Request): string => {
    const envUrl = process.env.APP_URL;
    if (envUrl && envUrl !== 'MY_APP_URL' && /^https?:\/\//i.test(envUrl)) {
      return envUrl.replace(/\/+$/, '');
    }
    const rawHost = String(req.get('x-forwarded-host') || req.get('host') || 'localhost:3000').split(',')[0].trim();
    const safeHost = /^[a-zA-Z0-9.:-]+$/.test(rawHost) ? rawHost : 'localhost:3000';
    const rawProto = String(req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
    const safeProto = rawProto === 'http' ? 'http' : 'https';
    return `${safeProto}://${safeHost}`;
  };

  app.get('/robots.txt', (req, res) => {
    const origin = resolvePublicOrigin(req);
    res.type('text/plain');
    res.send(`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolvePublicOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    res.type('application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${origin}/champions-league</loc>
    <lastmod>${today}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${origin}/laliga</loc>
    <lastmod>${today}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${origin}/premier-league</loc>
    <lastmod>${today}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${origin}/ligue-1</loc>
    <lastmod>${today}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${origin}/bundesliga</loc>
    <lastmod>${today}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${origin}/liga-mx</loc>
    <lastmod>${today}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${origin}/privacidad</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
  </url>
  <url>
    <loc>${origin}/terminos</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
  </url>
  <url>
    <loc>${origin}/contacto</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
  </url>
</urlset>
`);
  });

  app.get('/ads.txt', (_req, res) => {
    const adsTxt = (
      process.env.ADS_TXT_CONTENT ||
      'google.com, pub-2744211470252251, DIRECT, f08c47fec0942fa0'
    ).trim();
    res.type('text/plain');
    res.send(`${adsTxt}\n`);
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      const origin = resolvePublicOrigin(req);
      const cleanPath = req.path === '/' ? '/' : req.path.replace(/\/+$/, '');
      const canonicalUrl = `${origin}${cleanPath}`;
      const seo = getSeoForPath(req.path);
      const safeTitle = escapeHtml(seo.title);
      const safeDescription = escapeHtml(seo.description);
      const safeKeywords = escapeHtml(seo.keywords);
      const safeCanonical = escapeHtml(canonicalUrl);
      const safeOgImage = escapeHtml(`${origin}/og-banner.jpg`);

      let html = fs.readFileSync(indexPath, 'utf8');
      html = html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
        .replace(
          /<meta\s+name="description"[\s\S]*?\/>/i,
          `<meta name="description" content="${safeDescription}" />`
        )
        .replace(
          /<meta\s+name="keywords"[\s\S]*?\/>/i,
          `<meta name="keywords" content="${safeKeywords}" />`
        )
        .replace(
          /<meta\s+property="og:title"[\s\S]*?\/>/i,
          `<meta property="og:title" content="${safeTitle}" />`
        )
        .replace(
          /<meta\s+property="og:description"[\s\S]*?\/>/i,
          `<meta property="og:description" content="${safeDescription}" />`
        )
        .replace(
          /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/i,
          `<meta property="og:image" content="${safeOgImage}" />`
        )
        .replace(
          /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
          `<meta name="twitter:title" content="${safeTitle}" />`
        )
        .replace(
          /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
          `<meta name="twitter:description" content="${safeDescription}" />`
        )
        .replace(
          /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/i,
          `<meta name="twitter:image" content="${safeOgImage}" />`
        );

      const extraHeadTags: string[] = [
        `<link rel="canonical" href="${safeCanonical}" />`,
        `<meta property="og:url" content="${safeCanonical}" />`,
      ];

      const adsClient = (process.env.VITE_ADSENSE_CLIENT || '').trim();
      if (/^ca-pub-\d{10,20}$/.test(adsClient) && adsClient !== 'ca-pub-2744211470252251') {
        extraHeadTags.push(
          `<meta name="google-adsense-account" content="${escapeHtml(adsClient)}" />`,
          `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
            adsClient
          )}" crossorigin="anonymous"></script>`
        );
      }

      html = html.replace('</head>', `    ${extraHeadTags.join('\n    ')}\n  </head>`);
      res.type('html').send(html);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Liga MX Centro server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
