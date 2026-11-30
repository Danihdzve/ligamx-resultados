import { LEAGUE_SEO_MAP } from '../data/leagueSeo.ts';
import type { LeagueCode } from '../types/ligamx.ts';

interface LeagueSeoSectionProps {
  leagueCode: LeagueCode;
}

export function LeagueSeoSection({ leagueCode }: LeagueSeoSectionProps) {
  const seo = LEAGUE_SEO_MAP[leagueCode];

  return (
    <section
      aria-labelledby="league-info-heading"
      className="bg-white border border-slate-200 rounded-xl px-5 py-5 sm:px-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7">
          <h2
            id="league-info-heading"
            className="font-[family-name:var(--font-display)] text-base sm:text-lg font-bold text-slate-900"
          >
            {seo.heading}
          </h2>
          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600">
            {seo.summaryParagraph}
          </p>
        </div>

        <ul className="lg:col-span-5 space-y-2 text-xs sm:text-sm text-slate-700 lg:border-l lg:border-slate-100 lg:pl-5">
          {seo.highlights.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-700 shrink-0"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
