import React, { useState } from 'react';
import { RefreshCw, ExternalLink, Check, X } from 'lucide-react';
import {
  MensajeSugerido,
  marcarMensajeSugeridoInSupabase,
  marcarNoContactarInSupabase,
} from '../lib/supabaseClient';
import { confirmDialog } from '../utils/feedback';

interface ClientesParaEscribirHoyProps {
  mensajes: MensajeSugerido[];
  loading: boolean;
  loadError: string | null;
  onRefresh: () => void;
  onRemoveMensaje: (id: string) => void;
}

const MOTIVO_LABELS: Record<string, string> = {
  premio_completo: 'Premio listo',
  cerca_premio: 'Cerca del premio',
  fiel_alejado: 'Cliente fiel que se alejó',
  primera_compra: 'Primera compra',
  cumpleanos: 'Cumpleaños',
};

function getMotivoLabel(motivo: string): string {
  const key = String(motivo || '').trim().toLowerCase();
  return MOTIVO_LABELS[key] || motivo;
}

function getLastFourDigits(telefono: string): string {
  const digits = String(telefono || '').replace(/\D/g, '');
  if (!digits) return '----';
  return digits.slice(-4);
}

function buildWhatsAppUrl(telefono: string, texto: string): string {
  const cleanPhone = String(telefono || '').replace(/\D/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(texto || '')}`;
}

export const ClientesParaEscribirHoy: React.FC<ClientesParaEscribirHoyProps> = ({
  mensajes,
  loading,
  loadError,
  onRefresh,
  onRemoveMensaje,
}) => {
  const [savingActionById, setSavingActionById] = useState<
    Record<string, 'enviado' | 'descartado' | 'no_contactar' | undefined>
  >({});
  const [errorById, setErrorById] = useState<Record<string, string | undefined>>({});

  const clearCardSaving = (id: string) => {
    setSavingActionById((prev) => {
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
    mensaje: MensajeSugerido,
    estado: 'enviado' | 'descartado'
  ) => {
    if (savingActionById[mensaje.id]) return;

    clearCardError(mensaje.id);
    setSavingActionById((prev) => ({ ...prev, [mensaje.id]: estado }));

    const result = await marcarMensajeSugeridoInSupabase(mensaje.id, estado);

    clearCardSaving(mensaje.id);

    if (result.success) {
      onRemoveMensaje(mensaje.id);
    } else {
      setErrorById((prev) => ({
        ...prev,
        [mensaje.id]: 'No se pudo guardar. Intenta de nuevo.',
      }));
    }
  };

  const handleNoContactar = async (mensaje: MensajeSugerido) => {
    if (savingActionById[mensaje.id]) return;

    const confirmed = await confirmDialog({
      title: 'No contactar cliente',
      message: '¿Seguro? Esta persona no volverá a aparecer en la lista.',
      confirmText: 'Sí, no contactar',
      cancelText: 'Cancelar',
      variant: 'danger',
    });

    if (!confirmed) return;

    clearCardError(mensaje.id);
    setSavingActionById((prev) => ({ ...prev, [mensaje.id]: 'no_contactar' }));

    const result = await marcarNoContactarInSupabase(mensaje.cliente_id);

    clearCardSaving(mensaje.id);

    if (result.success) {
      onRemoveMensaje(mensaje.id);
    } else {
      setErrorById((prev) => ({
        ...prev,
        [mensaje.id]: 'No se pudo guardar. Intenta de nuevo.',
      }));
    }
  };

  return (
    <section className="w-full space-y-4">
      <div className="bg-white border border-[#E2E8F0] rounded-[8px] px-4 py-3.5 sm:px-5 sm:py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-[#2C3E50]">
            Clientes para escribir hoy
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {mensajes.length === 1
              ? '1 mensaje pendiente'
              : `${mensajes.length} mensajes pendientes`}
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

      {loading && mensajes.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-[8px] p-6 text-center">
          <p className="text-[14px] text-slate-500">Cargando clientes para escribir hoy...</p>
        </div>
      ) : loadError === 'SESSION_REQUIRED' && mensajes.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-[8px] p-6 text-center space-y-2">
          <p className="text-[14px] text-slate-500">
            Cierra sesión y vuelve a ingresar como Administrador para ver los clientes para escribir hoy.
          </p>
        </div>
      ) : loadError && mensajes.length === 0 ? (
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
      ) : mensajes.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-[8px] p-6 text-center">
          <p className="text-[14px] text-slate-500">
            Hoy no hay clientes para escribir. Vuelve mañana.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          {mensajes.map((mensaje) => {
            const savingAction = savingActionById[mensaje.id];
            const isSaving = Boolean(savingAction);
            const cardError = errorById[mensaje.id];
            const lastFour = getLastFourDigits(mensaje.telefono);
            const motivoLabel = getMotivoLabel(mensaje.motivo);
            const esRecordatorio =
              String(mensaje.tipo || '').trim().toLowerCase() === 'recordatorio';
            const whatsappUrl = buildWhatsAppUrl(mensaje.telefono, mensaje.texto);

            return (
              <article
                key={mensaje.id}
                className="bg-white border border-[#E2E8F0] rounded-[8px] p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-[15px] sm:text-base font-semibold text-[#2C3E50] break-words">
                      {mensaje.cliente_nombre || 'Cliente'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Teléfono terminado en {lastFour}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-[6px] text-xs font-medium bg-[#EBF5FB] text-[#4B9CD3] border border-[#AED6F1]">
                      {motivoLabel}
                    </span>
                    {esRecordatorio && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-[6px] text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                        Recordatorio
                      </span>
                    )}
                  </div>
                </div>

                <div className="border-t border-b border-[#E2E8F0] py-3.5">
                  <p className="text-[14px] leading-relaxed text-[#2C3E50] whitespace-pre-wrap break-words">
                    {mensaje.texto}
                  </p>
                </div>

                {cardError && (
                  <p role="alert" className="text-[13px] font-medium text-red-600">
                    {cardError}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-disabled={isSaving}
                    onClick={(e) => {
                      if (isSaving) e.preventDefault();
                    }}
                    className={`min-h-[46px] px-4 py-2.5 rounded-[6px] bg-[#4B9CD3] hover:bg-[#3A82B4] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                      isSaving ? 'pointer-events-none opacity-50' : ''
                    }`}
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" />
                    <span>Enviar por WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleMarcarEstado(mensaje, 'enviado')}
                    className="min-h-[46px] px-4 py-2.5 rounded-[6px] border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{savingAction === 'enviado' ? 'Guardando...' : 'Ya lo envié'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleMarcarEstado(mensaje, 'descartado')}
                    className="min-h-[46px] px-4 py-2.5 rounded-[6px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-slate-600 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <X className="w-4 h-4 shrink-0" />
                    <span>{savingAction === 'descartado' ? 'Guardando...' : 'Descartar'}</span>
                  </button>
                </div>

                <div className="pt-0.5 flex justify-start">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleNoContactar(mensaje)}
                    className="min-h-[36px] py-1.5 text-xs font-medium text-slate-500 hover:text-red-600 underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {savingAction === 'no_contactar'
                      ? 'Guardando...'
                      : 'Pidió no recibir mensajes'}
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

export default ClientesParaEscribirHoy;
