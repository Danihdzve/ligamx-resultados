import { ExternalLink, Megaphone } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export interface SponsorBanner {
  title: string;
  subtitle: string;
  ctaLabel: string;
  href: string;
  imageSrc?: string;
}

interface AdSlotProps {
  variant: 'leaderboard' | 'rectangle';
  placementLabel: string;
  slotId?: string;
  sponsor?: SponsorBanner;
  onOpenSponsorInfo: (placement: string) => void;
}

const ADSENSE_CLIENT = (
  import.meta.env.VITE_ADSENSE_CLIENT || 'ca-pub-2744211470252251'
).trim();
const VALID_ADSENSE_CLIENT = /^ca-pub-\d{10,20}$/.test(ADSENSE_CLIENT) ? ADSENSE_CLIENT : '';

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function AdSlot({
  variant,
  placementLabel,
  slotId,
  sponsor,
  onOpenSponsorInfo,
}: AdSlotProps) {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef<boolean>(false);
  const [adState, setAdState] = useState<'pending' | 'filled' | 'unfilled'>('pending');
  const validSlotId = slotId && /^\d{6,16}$/.test(slotId.trim()) ? slotId.trim() : '';
  const useAdSense = Boolean(VALID_ADSENSE_CLIENT && validSlotId);

  useEffect(() => {
    if (!useAdSense) return;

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

    if (!pushedRef.current) {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        pushedRef.current = true;
      } catch {
        // Ignore duplicate push during strict mode re-renders
      }
    }

    const insEl = insRef.current;
    if (!insEl) return;

    const syncAdStatus = () => {
      const status = insEl.getAttribute('data-ad-status');
      if (status === 'filled') {
        setAdState('filled');
        return true;
      }
      if (status === 'unfilled') {
        setAdState('unfilled');
        return true;
      }
      const iframe = insEl.querySelector('iframe');
      if (iframe && iframe.getBoundingClientRect().height > 10) {
        setAdState('filled');
        return true;
      }
      return false;
    };

    syncAdStatus();

    const observer = new MutationObserver(() => {
      syncAdStatus();
    });
    observer.observe(insEl, {
      attributes: true,
      attributeFilter: ['data-ad-status', 'data-adsbygoogle-status'],
      childList: true,
      subtree: true,
    });

    const fallbackTimer = window.setTimeout(() => {
      const resolved = syncAdStatus();
      if (!resolved) {
        setAdState('unfilled');
      }
    }, 2200);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [useAdSense, validSlotId]);

  const sizeLabel = variant === 'leaderboard' ? '728×90 / 320×100' : '300×250';
  const containerDimensions =
    variant === 'leaderboard'
      ? 'h-[90px] max-h-[100px]'
      : 'min-h-[250px]';

  if (useAdSense) {
    const isCollapsed = adState === 'unfilled';
    return (
      <aside
        aria-label={`Espacio publicitario: ${placementLabel}`}
        aria-hidden={isCollapsed || undefined}
        className={
          isCollapsed
            ? 'h-0 min-h-0 p-0 !m-0 border-0 overflow-hidden opacity-0 pointer-events-none'
            : 'bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex flex-col items-center justify-center transition-all'
        }
      >
        {!isCollapsed && (
          <span className="text-[11px] font-medium text-slate-400 mb-1">Publicidad</span>
        )}
        <div className={`w-full flex items-center justify-center overflow-hidden ${isCollapsed ? 'h-0' : containerDimensions}`}>
          <ins
            ref={insRef}
            className="adsbygoogle block w-full"
            style={
              variant === 'leaderboard'
                ? { display: 'block', width: '100%', maxHeight: '90px' }
                : { display: 'block', width: '100%' }
            }
            data-ad-client={VALID_ADSENSE_CLIENT}
            data-ad-slot={validSlotId}
            data-ad-format={variant === 'leaderboard' ? 'horizontal' : 'auto'}
            data-full-width-responsive="true"
          />
        </div>
      </aside>
    );
  }

  if (sponsor && isSafeHttpUrl(sponsor.href)) {
    return (
      <aside
        aria-label={`Patrocinador: ${sponsor.title}`}
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-4 py-1.5 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>Patrocinado</span>
          <span>{sizeLabel}</span>
        </div>
        <a
          href={sponsor.href}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className={`flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/80 transition-colors ${
            variant === 'rectangle' ? 'flex-col text-center justify-center min-h-[220px]' : ''
          }`}
        >
          {sponsor.imageSrc && isSafeHttpUrl(sponsor.imageSrc) && (
            <img
              src={sponsor.imageSrc}
              alt={sponsor.title}
              referrerPolicy="no-referrer"
              className="max-h-16 object-contain rounded"
            />
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">{sponsor.title}</p>
            <p className="text-xs text-slate-600 mt-0.5">{sponsor.subtitle}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 rounded-lg shrink-0 whitespace-nowrap">
            <span>{sponsor.ctaLabel}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </span>
        </a>
      </aside>
    );
  }

  return (
    <aside
      aria-label={`Espacio publicitario disponible: ${placementLabel}`}
      className={`bg-white border border-dashed border-slate-300 rounded-xl px-5 py-4 flex ${
        variant === 'rectangle'
          ? 'flex-col items-center justify-center text-center min-h-[250px] gap-3'
          : 'flex-col sm:flex-row sm:items-center justify-between gap-4 min-h-[92px]'
      }`}
    >
      <div className={`flex items-center gap-3 min-w-0 ${variant === 'rectangle' ? 'flex-col' : ''}`}>
        <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
          <Megaphone className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className={`flex items-center gap-2 text-xs text-slate-500 ${variant === 'rectangle' ? 'justify-center' : ''}`}>
            <span>Publicidad</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{sizeLabel}</span>
          </div>
          <p className="text-sm font-medium text-slate-900 mt-0.5">
            Espacio disponible · {placementLabel}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onOpenSponsorInfo(placementLabel)}
        className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
      >
        Anúnciate o configura AdSense
      </button>
    </aside>
  );
}
