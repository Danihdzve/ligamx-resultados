import { Mail, X } from 'lucide-react';
import { useEffect } from 'react';

export type LegalSection = 'privacidad' | 'terminos' | 'contacto';

interface LegalModalProps {
  section: LegalSection | null;
  onChangeSection: (section: LegalSection) => void;
  onClose: () => void;
}

const CONTACT_EMAIL = (import.meta.env.VITE_SPONSOR_EMAIL || '').trim();
const HAS_VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(CONTACT_EMAIL);

export function LegalModal({ section, onChangeSection, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!section) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [section, onClose]);

  if (!section) return null;

  const tabs: { id: LegalSection; label: string }[] = [
    { id: 'privacidad', label: 'Política de Privacidad' },
    { id: 'terminos', label: 'Términos de uso' },
    { id: 'contacto', label: 'Contacto' },
  ];

  const hostDisplay =
    typeof window !== 'undefined' && window.location.hostname
      ? window.location.hostname
      : 'resultadosfutbol.com.mx';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2
            id="legal-modal-title"
            className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900"
          >
            Información legal y contacto
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana legal"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-3 pb-2 border-b border-slate-100 flex items-center gap-1 overflow-x-auto">
          <div role="tablist" aria-label="Secciones legales" className="inline-flex gap-1 p-1 bg-slate-100 rounded-lg">
            {tabs.map((tab) => {
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onChangeSection(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-5 overflow-y-auto space-y-4 text-sm text-slate-700 leading-relaxed">
          {section === 'privacidad' && (
            <>
              <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900">
                Política de Privacidad
              </h3>
              <p>
                En <strong>Resultados Fútbol</strong> ({hostDisplay}) respetamos la privacidad de quienes nos visitan.
                Este sitio web ofrece consulta pública de marcadores, tablas generales y estadísticas de Liga MX, LaLiga,
                Premier League, Ligue 1 y Bundesliga sin solicitar registro de cuentas ni recopilar datos personales sensibles.
              </p>
              <h4 className="font-semibold text-slate-900 pt-1">
                Uso de cookies y publicidad de terceros (Google AdSense)
              </h4>
              <p>
                Los proveedores de publicidad externos, incluido <strong>Google</strong>, pueden utilizar cookies para
                mostrar anuncios basados en visitas anteriores del usuario a este sitio web o a otros sitios de internet.
              </p>
              <p>
                El uso de cookies de publicidad permite a Google y a sus socios mostrar anuncios relevantes para los
                usuarios. Puedes administrar o inhabilitar la publicidad personalizada en cualquier momento visitando{' '}
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 font-medium underline hover:text-emerald-800"
                >
                  Configuración de anuncios de Google
                </a>{' '}
                o consultando la{' '}
                <a
                  href="https://policies.google.com/technologies/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 font-medium underline hover:text-emerald-800"
                >
                  política de privacidad y publicidad de Google
                </a>
                .
              </p>
              <h4 className="font-semibold text-slate-900 pt-1">Registros técnicos</h4>
              <p>
                El servidor procesa solicitudes estándar (como dirección IP y agente de navegador) únicamente para
                entregar las páginas y mantener la disponibilidad y seguridad del servicio.
              </p>
            </>
          )}

          {section === 'terminos' && (
            <>
              <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900">
                Términos de Uso
              </h3>
              <p>
                El contenido publicado en <strong>Liga MX Centro</strong> ({hostDisplay}) tiene fines exclusivamente
                informativos y deportivos. Los marcadores, horarios, estadísticas y posiciones se actualizan de forma
                automática a partir de fuentes deportivas públicas en tiempo real.
              </p>
              <h4 className="font-semibold text-slate-900 pt-1">Propiedad intelectual</h4>
              <p>
                Los nombres comerciales, escudos y logotipos de los clubes y competencias mostrados pertenecen a sus
                respectivos titulares y se utilizan únicamente con fines informativos para identificar a los equipos participantes.
              </p>
              <h4 className="font-semibold text-slate-900 pt-1">Disponibilidad del servicio</h4>
              <p>
                Procuramos mantener la información actualizada en cada jornada; no obstante, los datos pueden presentar
                retrasos momentáneos o ajustes oficiales posteriores al cierre de cada encuentro.
              </p>
            </>
          )}

          {section === 'contacto' && (
            <>
              <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-slate-900">
                Contacto y Comentarios
              </h3>
              <p>
                Si deseas reportar una corrección en algún marcador, hacer sugerencias para mejorar el sitio o solicitar
                información sobre espacios publicitarios y patrocinios en <strong>{hostDisplay}</strong>, puedes
                comunicarte directamente con el equipo administrador.
              </p>

              {HAS_VALID_EMAIL ? (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">Correo oficial de contacto</p>
                    <p className="font-mono text-sm font-semibold text-slate-900">{CONTACT_EMAIL}</p>
                  </div>
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Contacto - Liga MX Centro')}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Enviar correo</span>
                  </a>
                </div>
              ) : (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-900">Canal de contacto</p>
                  <p>
                    Configura la variable <code className="font-mono text-slate-800">VITE_SPONSOR_EMAIL</code> en tu
                    entorno de servidor (por ejemplo <code className="font-mono text-slate-800">contacto@{hostDisplay}</code>)
                    para mostrar tu correo directo y habilitar el botón de envío.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
