import type { LeagueCode } from '../types/ligamx.ts';

export interface LeagueSeoMeta {
  code: LeagueCode;
  slug: string;
  title: string;
  description: string;
  keywords: string;
  heading: string;
  summaryParagraph: string;
  highlights: string[];
}

export const HOME_DEFAULT_SEO = {
  title: 'Resultados Fútbol — Champions, Ligas Europeas y Liga MX',
  description:
    'Consulta resultados de fútbol hoy, tabla general y goleadores en vivo de Champions League, LaLiga, Premier League, Ligue 1, Bundesliga y Liga MX.',
  keywords:
    'champions league hoy, resultados futbol hoy, laliga espana, premier league, ligue 1, bundesliga, tabla general liga mx, tabla de goleo',
};

export const LEAGUE_SEO_MAP: Record<LeagueCode, LeagueSeoMeta> = {
  'uefa.champions': {
    code: 'uefa.champions',
    slug: '/champions-league',
    title: 'Champions League Hoy — Resultados, Tabla y Goleo',
    description:
      'Sigue la UEFA Champions League en vivo: resultados de hoy, tabla general de 36 clubes, puestos de Octavos de Final, goleadores y asistencias.',
    keywords:
      'champions league hoy, resultados champions league, tabla champions league, goleadores champions league, octavos champions en vivo',
    heading: 'Acerca de la UEFA Champions League en vivo',
    summaryParagraph:
      'Consulta en tiempo real los marcadores de cada jornada de la UEFA Champions League, la clasificación general de los 36 clubes en la Fase de Liga, los puestos directos a Octavos de Final, zona de Playoffs y los máximos goleadores y asistidores del torneo europeo.',
    highlights: [
      'Tabla única de 36 equipos con zona de Octavos y Playoffs.',
      'Resultados de martes y miércoles con estadísticas por partido.',
      'Tabla de goleo individual y asistencias de la Champions League.',
    ],
  },
  'esp.1': {
    code: 'esp.1',
    slug: '/laliga',
    title: 'LaLiga España — Resultados, Tabla y Goleadores Hoy',
    description:
      'Consulta resultados de LaLiga de España en vivo, tabla de posiciones, puestos de Champions League, tabla de goleo y estadísticas por jornada.',
    keywords:
      'resultados laliga hoy, tabla de posiciones laliga espana, goleadores laliga, pichichi espana, partidos futbol espana en vivo',
    heading: 'Acerca de LaLiga de España en vivo',
    summaryParagraph:
      'Sigue jornada a jornada toda la actividad de la Primera División de España. Revisa los marcadores en directo, la lucha por el título, los puestos de clasificación a Champions League, Europa League y Conference League, además de los máximos goleadores y asistentes del campeonato.',
    highlights: [
      'Posiciones actualizadas con zonas europeas y descenso.',
      'Tabla de goleadores y líderes de asistencias de LaLiga.',
      'Detalle de posesión, remates y eventos clave por encuentro.',
    ],
  },
  'eng.1': {
    code: 'eng.1',
    slug: '/premier-league',
    title: 'Premier League — Marcadores, Tabla y Goleo Hoy',
    description:
      'Sigue los resultados de la Premier League de Inglaterra en vivo, clasificación general, tabla de goleadores, asistencias y calendario completo.',
    keywords:
      'resultados premier league hoy, tabla premier league inglaterra, goleadores premier league, marcadores futbol ingles en vivo',
    heading: 'Acerca de la Premier League en vivo',
    summaryParagraph:
      'Mantente al día con la liga inglesa: partidos de hoy y próximos horarios, marcadores en tiempo real y tabla de posiciones completa. Consulta qué equipos están en zona de competencias europeas y sigue la pelea por la Bota de Oro en la tabla de goleo.',
    highlights: [
      'Resultados en vivo y horarios de la jornada en Inglaterra.',
      'Clasificación con diferencia de goles y zonas de Champions.',
      'Líderes de goleo individual y asistencias actualizados.',
    ],
  },
  'fra.1': {
    code: 'fra.1',
    slug: '/ligue-1',
    title: 'Ligue 1 Francia — Resultados, Tabla y Goleadores',
    description:
      'Consulta los marcadores en vivo de la Ligue 1 de Francia, tabla general actualizada, líderes de goleo, asistencias y estadísticas por partido.',
    keywords:
      'resultados ligue 1 francia, tabla general ligue 1, goleadores futbol frances, marcadores ligue 1 hoy',
    heading: 'Acerca de la Ligue 1 de Francia en vivo',
    summaryParagraph:
      'Encuentra los marcadores actualizados de la máxima categoría del fútbol francés, junto con la clasificación general, los puestos de clasificación europea y zona de descenso, y el listado de los principales goleadores y pasadores de la temporada.',
    highlights: [
      'Marcadores por fecha y estadísticas completas por encuentro.',
      'Tabla de posiciones con puestos de Champions, Europa y promoción.',
      'Top 15 de goleadores y asistidores de la Ligue 1.',
    ],
  },
  'ger.1': {
    code: 'ger.1',
    slug: '/bundesliga',
    title: 'Bundesliga Alemania — Tabla, Resultados y Goleo',
    description:
      'Revisa resultados en vivo de la Bundesliga de Alemania, tabla de posiciones, zona de Champions League, tabla de goleadores y estadísticas hoy.',
    keywords:
      'resultados bundesliga hoy, tabla bundesliga alemania, goleadores bundesliga, marcadores futbol aleman en vivo',
    heading: 'Acerca de la Bundesliga de Alemania en vivo',
    summaryParagraph:
      'Sigue toda la emoción del fútbol alemán en tiempo real: resultados de cada jornada, próximos partidos, tabla general de los 18 clubes y la carrera por el liderato de goleo y asistencias de la Bundesliga.',
    highlights: [
      'Tabla general de la Bundesliga con zonas europeas y descenso.',
      'Resumen rápido del líder, mejor ofensiva y máximo goleador.',
      'Marcadores en directo y estadísticas detalladas por club.',
    ],
  },
  'mex.1': {
    code: 'mex.1',
    slug: '/liga-mx',
    title: 'Liga MX Hoy — Tabla General, Goleo y Resultados',
    description:
      'Sigue la Liga MX en vivo: partidos de hoy, tabla general actualizada, líderes de goleo, Liguilla y estadísticas oficiales al instante.',
    keywords:
      'resultados liga mx hoy, tabla general liga mx, tabla de goleo liga mx, liguilla liga mx, marcadores futbol mexicano en vivo',
    heading: 'Acerca de la Liga BBVA MX en vivo',
    summaryParagraph:
      'Consulta en un solo lugar el calendario actualizado de la Liga BBVA MX, marcadores minuto a minuto, estadísticas por partido y la tabla general oficial. Revisa qué clubes ocupan puestos directos a Liguilla, zona de Play-In y quién lidera la tabla de goleo y asistencias del torneo.',
    highlights: [
      'Tabla general actualizada al instante tras cada jornada.',
      'Cruces de Play-In y series de Liguilla con marcador global.',
      'Tabla de goleo individual, asistencias y promedio por partido.',
    ],
  },
};

export function getSeoForPath(pathname: string, selectedLeague?: LeagueCode): {
  title: string;
  description: string;
  keywords: string;
} {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '' || clean === '/') {
    if (selectedLeague && selectedLeague !== 'uefa.champions') {
      const m = LEAGUE_SEO_MAP[selectedLeague];
      return { title: m.title, description: m.description, keywords: m.keywords };
    }
    return HOME_DEFAULT_SEO;
  }

  const matched = Object.values(LEAGUE_SEO_MAP).find((item) => item.slug === clean);
  if (matched) {
    return {
      title: matched.title,
      description: matched.description,
      keywords: matched.keywords,
    };
  }

  if (selectedLeague && selectedLeague in LEAGUE_SEO_MAP) {
    const m = LEAGUE_SEO_MAP[selectedLeague];
    return { title: m.title, description: m.description, keywords: m.keywords };
  }

  return HOME_DEFAULT_SEO;
}
