export type LeagueCode = 'uefa.champions' | 'mex.1' | 'esp.1' | 'eng.1' | 'fra.1' | 'ger.1';

export type MatchState = 'pre' | 'in' | 'post';

export type ZoneType =
  | 'playoff'
  | 'ucl'
  | 'uel'
  | 'uecl'
  | 'relegation-playoff'
  | 'relegation'
  | null;

export interface TeamInfo {
  id: string;
  name: string;
  shortName: string;
  abbreviation: string;
  logo: string | null;
  score: string;
  winner: boolean;
  form?: string;
  aggregateScore?: number;
}

export interface MatchVenue {
  name: string;
  city: string;
}

export interface MatchSeries {
  title: string;
  legDisplay: string;
  completed: boolean;
  note: string;
}

export interface MatchItem {
  id: string;
  date: string;
  calendarDate: string;
  name: string;
  shortName: string;
  state: MatchState;
  statusName: string;
  statusLabel: string;
  clock: string;
  venue: MatchVenue | null;
  home: TeamInfo;
  away: TeamInfo;
  series: MatchSeries | null;
}

export interface StandingEntry {
  rank: number;
  teamId: string;
  name: string;
  abbreviation: string;
  logo: string | null;
  gamesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  zoneLabel: string | null;
  zoneType: ZoneType;
  isPlayoffZone: boolean;
}

export interface ScorerEntry {
  rank: number;
  playerId: string;
  name: string;
  jersey: string | null;
  teamId: string;
  teamName: string;
  teamAbbreviation: string;
  teamLogo: string | null;
  appearances: number;
  goals: number;
  assists: number;
}

export interface LeagueMeta {
  code: LeagueCode;
  name: string;
  country: string;
  seasonDisplay: string;
  stageLabel: string;
  logo: string | null;
}

export interface CalendarDateOption {
  dateKey: string;
  isoDate: string;
}

export interface LigaMxOverviewResponse {
  league: LeagueMeta;
  standings: StandingEntry[];
  standingsTitle: string;
  topScorers: ScorerEntry[];
  topAssists: ScorerEntry[];
  matches: MatchItem[];
  calendarDates: CalendarDateOption[];
  selectedDate: string;
  fetchedAt: string;
}

export interface KeyEventItem {
  id: string;
  clock: string;
  period: number;
  type: 'goal' | 'yellow-card' | 'red-card' | 'substitution' | 'var' | 'other';
  typeLabel: string;
  text: string;
  teamId: string;
  teamName: string;
  participants: string[];
  isScoringPlay: boolean;
}

export interface StatComparisonItem {
  key: string;
  label: string;
  homeValue: string;
  awayValue: string;
  homeNumeric: number;
  awayNumeric: number;
}

export interface MatchDetailResponse {
  id: string;
  leagueCode: LeagueCode;
  date: string;
  state: MatchState;
  statusLabel: string;
  clock: string;
  venue: MatchVenue | null;
  attendance: number | null;
  home: TeamInfo;
  away: TeamInfo;
  series: MatchSeries | null;
  keyEvents: KeyEventItem[];
  stats: StatComparisonItem[];
  fetchedAt: string;
}
