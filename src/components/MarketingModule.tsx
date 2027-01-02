import React, { useState, useMemo, useEffect, useRef } from 'react';
import { RefreshCw, Copy, Check, X } from 'lucide-react';
import {
  IdeaMarketing,
  IdeaMarketingEstado,
  marcarIdeaMarketingInSupabase,
} from '../lib/supabaseClient';

interface MarketingModuleProps {
  ideas: IdeaMarketing[];
  loading: boolean;
  loadError: string | null;
  onRefresh: () => void;
  onUpdateIdeaEstado: (
    id: string,
    estado: 'aprobada' | 'publicada' | 'descartada',
    nota: string | null
  ) => void;
}

type FiltroMarketing = 'pendientes' | 'aprobadas' | 'publicadas' | 'todas';

const ESTADO_LABELS: Record<IdeaMarketingEstado, string> = {
  pendiente: 'Pendiente',
  aprobada: 'Aprobada',
  publicada: 'Publicada',
  descartada: 'Descartada',
};

function getEstadoBadgeClass(estado: IdeaMarketingEstado): string {
  switch (estado) {
    case 'aprobada':
      return 'bg-[#EBF5FB] text-[#4B9CD3] border border-[#AED6F1]';
    case 'publicada':
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
    case 'descartada':
      return 'bg-red-50 text-red-600 border border-red-200';
    case 'pendiente':
    default:
      return 'bg-slate-100 text-slate-600 border border-[#E2E8F0]';
  }
}

function getTipoLabel(tipo: string): string {
  return String(tipo || '').trim().toLowerCase() === 'video'
    ? 'Video'
    : 'Idea para grabar';
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const MarketingModule: React.FC<MarketingModuleProps> = ({
  ideas,
  loading,
  loadError,
  onRefresh,
  onUpdateIdeaEstado,
}) => {
  const [filtro, setFiltro] = useState<FiltroMarketing>('pendientes');
  const [savingById, setSavingById] = useState<
    Record<string, 'aprobada' | 'publicada' | 'descartada' | undefined>
  >({});
  const [errorById, setErrorById] = useState<Record<string, string | undefined>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [discardOpenId, setDiscardOpenId] = useState<string | null>(null);
  const [discardNotesById, setDiscardNotesById] = useState<Record<string, string>>({});
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const counts = useMemo(() => {
    let pendientes = 0;
    let aprobadas = 0;
    let publicadas = 0;
    for (const idea of ideas) {
      if (idea.estado === 'pendiente') pendientes += 1;
      else if (idea.estado === 'aprobada') aprobadas += 1;
      else if (idea.estado === 'publicada') publicadas += 1;
    }
    return {
      pendientes,
      aprobadas,
      publicadas,
      todas: ideas.length,
    };
  }, [ideas]);

  const filteredIdeas = useMemo(() => {
    if (filtro === 'pendientes') return ideas.filter((i) => i.estado === 'pendiente');
    if (filtro === 'aprobadas') return ideas.filter((i) => i.estado === 'aprobada');
    if (filtro === 'publicadas') return ideas.filter((i) => i.estado === 'publicada');
    return ideas;
  }, [ideas, filtro]);

  const clearCardSaving = (id: string) => {
    setSavingById((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const clearCardError = (id: string) => {
    setErrorById((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleMarcarEstado = async (
    idea: IdeaMarketing,
    nuevoEstado: 'aprobada' | 'publicada' | 'descartada',
    nota: string | null = null
  ) => {
    if (savingById[idea.id]) return;

    clearCardError(idea.id);
    setSavingById((prev) => ({ ...prev, [idea.id]: nuevoEstado }));

    const cleanNota = nota && nota.trim() ? nota.trim() : null;
    const result = await marcarIdeaMarketingInSupabase(idea.id, nuevoEstado, cleanNota);

    clearCardSaving(idea.id);

    if (result.success) {
      if (discardOpenId === idea.id) {
        setDiscardOpenId(null);
      }
      setDiscardNotesById((prev) => {
        if (!(idea.id in prev)) return prev;
        const next = { ...prev };
        delete next[idea.id];
        return next;
      });
      onUpdateIdeaEstado(idea.id, nuevoEstado, cleanNota);
    } else {
      setErrorById((prev) => ({
        ...prev,
        [idea.id]: 'No se pudo guardar. Intenta de nuevo.',
      }));
    }
  };

  const handleCopy = async (idea: IdeaMarketing) => {
    const combined = [idea.texto_publicar?.trim(), idea.hashtags?.trim()]
      .filter(Boolean)
      .join('\n\n');

    const ok = await copyTextToClipboard(combined);
    if (!ok) return;

    setCopiedId(idea.id);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId((curr) => (curr === idea.id ? null : curr));
    }, 2400);
  };

  const filterTabs: Array<{ id: FiltroMarketing; label: string; count: number }> = [
    { id: 'pendientes', label: 'Pendientes', count: counts.pendientes },
    { id: 'aprobadas', label: 'Aprobadas', count: counts.aprobadas },
    { id: 'publicadas', label: 'Publicadas', count: counts.publicadas },
    { id: 'todas', label: 'Todas', count: counts.todas },
  ];

  return (
    <section className="w-full space-y-4">
      <div className="bg-white border border-[#E2E8F0] rounded-[8px] px-4 py-3.5 sm:px-5 sm:py-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[#2C3E50]">
              Marketing
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {counts.pendientes === 1
                ? '1 idea pendiente'
                : `${counts.pendientes} ideas pendientes`}
            </p>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="min-h-[40px] px-3.5 py-2 rounded-[6px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>

        <div className="flex items-center gap-5 border-b border-[#E2E8F0] overflow-x-auto scrollbar-none">
          {filterTabs.map((tab) => {
            const isActive = filtro === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFiltro(tab.id)}
                className={`pb-2.5 text-sm whitespace-nowrap border-b-2 transition-colors cursor-pointer tabular-nums ${
                  isActive
                    ? 'border-[#4B9CD3] text-[#4B9CD3] font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 font-medium'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>
      </div>

      {loading && ideas.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-[8px] p-6 text-center">
          <p className="text-[14px] text-slate-500">Cargando ideas de marketing...</p>
        </div>
      ) : loadError === 'SESSION_REQUIRED' && ideas.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-[8px] p-6 text-center">
          <p className="text-[14px] text-slate-500">
            Cierra sesión y vuelve a ingresar como Administrador para ver las ideas de marketing.
          </p>
        </div>
      ) : loadError && ideas.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-[8px] p-6 text-center space-y-3">
          <p className="text-[14px] text-red-600">
            No se pudo cargar la lista. Intenta de nuevo.
          </p>
          <button
            type="button"
            onClick={onRefresh}
            className="min-h-[44px] px-4 rounded-[6px] bg-[#4B9CD3] hover:bg-[#3A82B4] text-white text-sm font-semibold cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      ) : filteredIdeas.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-[8px] p-6 text-center">
          <p className="text-[14px] text-slate-500">
            Todavía no hay ideas. Cada semana aparecen aquí cuando el agente de marketing esté encendido.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredIdeas.map((idea) => {
            const savingAction = savingById[idea.id];
            const isSaving = Boolean(savingAction);
            const cardError = errorById[idea.id];
            const isCopied = copiedId === idea.id;
            const isDiscardOpen = discardOpenId === idea.id;
            const discardNote = discardNotesById[idea.id] || '';
            const tipoLabel = getTipoLabel(idea.tipo);
            const estadoLabel = ESTADO_LABELS[idea.estado] || 'Pendiente';

            return (
              <article
                key={idea.id}
                className="bg-white border border-[#E2E8F0] rounded-[8px] p-4 sm:p-5 space-y-4"
              >
                {/* Encabezado: título + tipo + estado */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-base sm:text-lg font-semibold text-[#2C3E50] break-words">
                      {idea.titulo || 'Idea sin título'}
                    </h3>
                    {idea.semana && (
                      <p className="text-xs text-slate-500 tabular-nums">
                        Semana {idea.semana}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[#EBF5FB] text-[#4B9CD3] border border-[#AED6F1]">
                      {tipoLabel}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-[6px] text-xs font-medium ${getEstadoBadgeClass(
                        idea.estado
                      )}`}
                    >
                      {estadoLabel}
                    </span>
                  </div>
                </div>

                {/* Tendencia de la semana */}
                {(idea.tendencia || idea.fuente) && (
                  <div className="border-t border-[#E2E8F0] pt-3.5 space-y-1">
                    <p className="text-xs font-semibold text-slate-500">
                      Tendencia de la semana
                    </p>
                    {idea.tendencia && (
                      <p className="text-[14px] text-[#2C3E50] leading-relaxed whitespace-pre-wrap break-words">
                        {idea.tendencia}
                      </p>
                    )}
                    {idea.fuente && (
                      <p className="text-xs text-slate-500 break-words">
                        Fuente: {idea.fuente}
                      </p>
                    )}
                  </div>
                )}

                {/* Gancho (primeros 3 segundos) */}
                {idea.gancho && (
                  <div className="border-t border-[#E2E8F0] pt-3.5 space-y-1">
                    <p className="text-xs font-semibold text-slate-500">
                      Gancho (primeros 3 segundos)
                    </p>
                    <p className="text-base sm:text-[18px] font-semibold text-[#2C3E50] leading-snug whitespace-pre-wrap break-words">
                      {idea.gancho}
                    </p>
                  </div>
                )}

                {/* Historia */}
                {idea.guion && (
                  <div className="border-t border-[#E2E8F0] pt-3.5 space-y-1">
                    <p className="text-xs font-semibold text-slate-500">
                      Historia
                    </p>
                    <p className="text-[14px] text-[#2C3E50] leading-relaxed whitespace-pre-wrap break-words">
                      {idea.guion}
                    </p>
                  </div>
                )}

                {/* Texto para publicar + hashtags + botón Copiar texto */}
                {(idea.texto_publicar || idea.hashtags) && (
                  <div className="border-t border-[#E2E8F0] pt-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-500">
                        Texto para publicar
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopy(idea)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-[6px] border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          isCopied
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-[#E2E8F0] bg-white hover:bg-slate-50 text-[#2C3E50]'
                        }`}
                      >
                        {isCopied ? (
                          <span>Copiado ✓</span>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 shrink-0" />
                            <span>Copiar texto</span>
                          </>
                        )}
                      </button>
                    </div>

                    {idea.texto_publicar && (
                      <p className="text-[14px] text-[#2C3E50] leading-relaxed whitespace-pre-wrap break-words">
                        {idea.texto_publicar}
                      </p>
                    )}

                    {idea.hashtags && (
                      <p className="text-[13px] text-slate-500 leading-relaxed whitespace-pre-wrap break-words">
                        {idea.hashtags}
                      </p>
                    )}
                  </div>
                )}

                {/* Línea de video si tiene valor */}
                {idea.video && (
                  <div className="border-t border-[#E2E8F0] pt-3">
                    <p className="text-[13px] font-medium text-[#2C3E50] break-words">
                      Video: {idea.video} (te llegó por el chat)
                    </p>
                  </div>
                )}

                {/* Nota guardada si fue descartada con motivo */}
                {idea.nota && idea.estado === 'descartada' && (
                  <div className="border-t border-[#E2E8F0] pt-3">
                    <p className="text-xs text-slate-500 break-words">
                      Nota: {idea.nota}
                    </p>
                  </div>
                )}

                {/* Error de guardado */}
                {cardError && (
                  <p role="alert" className="text-[13px] font-medium text-red-600">
                    {cardError}
                  </p>
                )}

                {/* Caja opcional de motivo antes de descartar */}
                {isDiscardOpen && (
                  <div className="border-t border-[#E2E8F0] pt-3.5 space-y-2.5">
                    <label
                      htmlFor={`discard-note-${idea.id}`}
                      className="block text-xs font-medium text-slate-600"
                    >
                      ¿Por qué no sirve? (ayuda a mejorar las próximas)
                    </label>
                    <textarea
                      id={`discard-note-${idea.id}`}
                      rows={2}
                      value={discardNote}
                      disabled={isSaving}
                      onChange={(e) =>
                        setDiscardNotesById((prev) => ({
                          ...prev,
                          [idea.id]: e.target.value,
                        }))
                      }
                      placeholder="Escribe un motivo opcional..."
                      className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-[6px] bg-white text-[#2C3E50] focus:outline-none focus:border-[#4B9CD3]"
                    />
                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() =>
                          handleMarcarEstado(idea, 'descartada', discardNote)
                        }
                        className="min-h-[44px] px-4 py-2 rounded-[6px] border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <span>
                          {savingAction === 'descartada'
                            ? 'Guardando...'
                            : 'Confirmar descarte'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => setDiscardOpenId(null)}
                        className="min-h-[44px] px-4 py-2 rounded-[6px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-slate-600 text-sm font-medium inline-flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {/* Botones de acción */}
                <div className="border-t border-[#E2E8F0] pt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleMarcarEstado(idea, 'aprobada', null)}
                    className="min-h-[46px] px-4 py-2.5 rounded-[6px] bg-[#4B9CD3] hover:bg-[#3A82B4] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      {savingAction === 'aprobada' ? 'Guardando...' : 'Aprobar'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleMarcarEstado(idea, 'publicada', null)}
                    className="min-h-[46px] px-4 py-2.5 rounded-[6px] border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      {savingAction === 'publicada'
                        ? 'Guardando...'
                        : 'Ya la publiqué'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      clearCardError(idea.id);
                      setDiscardOpenId((prev) => (prev === idea.id ? null : idea.id));
                    }}
                    className="min-h-[46px] px-4 py-2.5 rounded-[6px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-slate-600 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <X className="w-4 h-4 shrink-0" />
                    <span>Descartar</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default MarketingModule;
