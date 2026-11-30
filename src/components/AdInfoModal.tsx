import { Mail, X } from 'lucide-react';
import { useEffect } from 'react';

interface AdInfoModalProps {
  placement: string | null;
  onClose: () => void;
}

const SPONSOR_EMAIL = (import.meta.env.VITE_SPONSOR_EMAIL || '').trim();

export function AdInfoModal({ placement, onClose }: AdInfoModalProps) {
  useEffect(() => {
    if (!placement) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [placement, onClose]);

  if (!placement) return null;

  const hasValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(SPONSOR_EMAIL);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-info-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="ad-info-title"
              className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900"
            >
              Espacios publicitarios disponibles
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Ubicación seleccionada: {placement}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4 text-sm text-slate-700">
          <p className="leading-relaxed">
            Este sitio cuenta con tres ubicaciones optimizadas para anuncios sin bloquear marcadores ni resultados en vivo:
          </p>

          <ul className="space-y-2 text-xs text-slate-600 border border-slate-200 rounded-lg divide-y divide-slate-100">
            <li className="px-4 py-2.5 flex items-center justify-between gap-3">
              <span className="font-medium text-slate-900">Banner superior intermedio</span>
              <span className="font-mono tabular-nums">728×90 / 320×100</span>
            </li>
            <li className="px-4 py-2.5 flex items-center justify-between gap-3">
              <span className="font-medium text-slate-900">Bloque lateral bajo partidos</span>
              <span className="font-mono tabular-nums">300×250</span>
            </li>
            <li className="px-4 py-2.5 flex items-center justify-between gap-3">
              <span className="font-medium text-slate-900">Banner inferior</span>
              <span className="font-mono tabular-nums">728×90 / 320×100</span>
            </li>
          </ul>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 space-y-1.5">
            <p className="font-semibold text-slate-900">Cómo activar Google AdSense</p>
            <p>
              Configura las variables <code className="font-mono text-slate-800">VITE_ADSENSE_CLIENT</code>,{' '}
              <code className="font-mono text-slate-800">VITE_AD_SLOT_TOP</code>,{' '}
              <code className="font-mono text-slate-800">VITE_AD_SLOT_SIDEBAR</code>,{' '}
              <code className="font-mono text-slate-800">VITE_AD_SLOT_BOTTOM</code> y{' '}
              <code className="font-mono text-slate-800">ADS_TXT_CONTENT</code> en tu entorno de despliegue. La ruta{' '}
              <code className="font-mono text-slate-800">/ads.txt</code> ya está lista.
            </p>
          </div>

          {hasValidEmail && (
            <div className="pt-1 flex justify-end">
              <a
                href={`mailto:${SPONSOR_EMAIL}?subject=${encodeURIComponent(
                  `Publicidad en Liga MX Centro (${placement})`
                )}`}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Contactar para patrocinio</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
