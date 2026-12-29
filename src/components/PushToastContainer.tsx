import React, { useEffect, useState } from 'react';
import { ToastNotification } from '../types';

export function formatMetodoPagoLabel(method?: string): string {
  if (!method) return 'Efectivo';
  const m = method.toLowerCase();
  if (m.includes('tarjeta') || m.includes('datafono') || m.includes('datáfono')) return 'Tarjeta (Datáfono)';
  if (m.includes('transferencia') || m.includes('nequi') || m.includes('bancolombia')) return 'Transferencia (Nequi/Bancolombia)';
  if (m.includes('rappi')) return 'Rappi';
  if (m.includes('efectivo')) return 'Efectivo';
  return method;
}

interface PushToastContainerProps {
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
}

export function PushToastContainer({ toasts, onDismiss }: PushToastContainerProps) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      id="push-notifications-toast-container"
      className="fixed top-4 right-4 sm:top-5 sm:right-5 z-50 flex flex-col gap-3 max-w-sm sm:max-w-md w-full px-3 pointer-events-none"
    >
      {toasts.map(toast => (
        <PushToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function PushToastCard({ toast, onDismiss }: { toast: ToastNotification; onDismiss: (id: string) => void; key?: string }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => {
      onDismiss(toast.id);
    }, 250);
  };

  return (
    <div
      className={`transform transition-all duration-300 ease-out pointer-events-auto ${
        isVisible ? 'translate-y-0 opacity-100 scale-100' : '-translate-y-4 opacity-0 scale-95'
      }`}
    >
      {toast.kind === 'sale_ticket' && (
        <div className="bg-white border border-slate-200/80 shadow-[0_12px_32px_rgba(15,23,42,0.12)] rounded-2xl p-4 text-slate-800 relative">
          <div className="flex justify-between items-start border-b border-slate-100 pb-2.5 mb-2.5">
            <div>
              <span className="text-[11px] font-medium text-[#4B9CD3] block">Factura de Venta</span>
              <h4 className="text-xs font-semibold text-slate-900">{toast.title || "Venta Registrada con Éxito"}</h4>
            </div>
            <button
              onClick={handleClose}
              className="text-slate-400 hover:text-slate-600 font-medium text-xs px-1.5 py-0.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
              title="Cerrar notificación"
            >
              ✕
            </button>
          </div>

          <div className="space-y-2 text-xs">
            {/* Detalle de Artículos */}
            <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
              <span className="text-[11px] font-medium text-slate-500 block mb-1">Detalle de artículos</span>
              <ul className="divide-y divide-slate-100">
                {toast.articulos && toast.articulos.length > 0 ? (
                  toast.articulos.map((art, idx) => (
                    <li key={idx} className="flex justify-between items-center py-1 font-medium text-slate-700 text-[11px]">
                      <span>{art.cantidad} {art.nombre}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-slate-500 py-1">1 Producto Registrado</li>
                )}
              </ul>
            </div>

            {/* Cliente Fidelizado (Si existe) */}
            {toast.clienteNombre && (
              <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-100 flex justify-between items-center text-[11px]">
                <span className="text-[11px] font-medium text-slate-500">Cliente fidelizado</span>
                <span className="font-semibold text-slate-900">
                  {toast.clienteNombre} {toast.clienteTelefono ? `(${toast.clienteTelefono})` : ''}
                </span>
              </div>
            )}

            {/* Medio de Pago & Total */}
            <div className="grid grid-cols-2 gap-2 bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
              <div>
                <span className="text-[11px] font-medium text-slate-500 block">Medio de pago</span>
                <span className="font-semibold text-slate-900 text-xs">{formatMetodoPagoLabel(toast.metodoPago)}</span>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-medium text-slate-500 block">Total facturado</span>
                <span className="font-semibold text-[#4B9CD3] text-sm tabular-nums">${(toast.total || 0).toFixed(2)}</span>
              </div>
            </div>

            {/* Colaborador & Hora */}
            <div className="flex justify-between items-center text-[11px] text-slate-500 pt-1.5 border-t border-slate-100">
              <span>Colaborador: <strong className="text-slate-900 font-semibold">{toast.colaborador || 'Staff'}</strong></span>
              <span>{toast.horaStr || 'Ahora'}</span>
            </div>
          </div>
        </div>
      )}

      {toast.kind === 'cash_closure' && (
        <div className="bg-white border border-slate-200/80 shadow-[0_12px_32px_rgba(15,23,42,0.14)] rounded-2xl p-4 text-slate-800 relative">
          <div className="flex justify-between items-start border-b border-slate-100 pb-2.5 mb-2.5">
            <div>
              <span className="text-[11px] font-medium text-[#4B9CD3] block">Cierre de caja</span>
              <h4 className="text-xs font-semibold text-slate-900">Cierre confirmado · {toast.colaborador}</h4>
            </div>
            <button
              onClick={handleClose}
              className="text-slate-400 hover:text-slate-600 font-medium text-xs px-1.5 py-0.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
              title="Cerrar notificación"
            >
              ✕
            </button>
          </div>

          <div className="space-y-2 text-xs">
            {/* Total General Facturado */}
            <div className="bg-[#EBF5FB]/70 border border-[#AED6F1] p-2.5 rounded-xl flex justify-between items-center">
              <span className="text-xs font-medium text-slate-700">Total facturado</span>
              <span className="text-base font-semibold text-[#4B9CD3] tabular-nums">${(toast.totalGeneral || 0).toFixed(2)}</span>
            </div>

            {/* Desglose por Medio de Pago */}
            <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-100 space-y-1.5">
              <span className="text-[11px] font-medium text-slate-500 block">Desglose por medio de pago</span>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <div className="bg-white p-1.5 rounded-lg border border-slate-100 flex justify-between">
                  <span className="text-slate-500 font-medium">Efectivo</span>
                  <span className="font-semibold text-slate-800 tabular-nums">${(toast.desglose?.efectivo || 0).toFixed(2)}</span>
                </div>
                <div className="bg-white p-1.5 rounded-lg border border-slate-100 flex justify-between">
                  <span className="text-slate-500 font-medium">Tarjeta</span>
                  <span className="font-semibold text-slate-800 tabular-nums">${(toast.desglose?.tarjeta || 0).toFixed(2)}</span>
                </div>
                <div className="bg-white p-1.5 rounded-lg border border-slate-100 flex justify-between">
                  <span className="text-slate-500 font-medium">Transferencia</span>
                  <span className="font-semibold text-slate-800 tabular-nums">${(toast.desglose?.transferencia || 0).toFixed(2)}</span>
                </div>
                <div className="bg-white p-1.5 rounded-lg border border-slate-100 flex justify-between">
                  <span className="text-slate-500 font-medium">Rappi</span>
                  <span className="font-semibold text-slate-800 tabular-nums">${(toast.desglose?.rappi || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Estado de Validación */}
            <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
              <span className="text-[11px] font-medium text-slate-500 block mb-0.5">Estado de validación</span>
              <span className="font-semibold text-xs text-slate-900 block">{toast.estadoValidacion || 'Efectivo Conciliado'}</span>
            </div>

            <div className="text-[11px] text-slate-400 text-right">
              <span>{toast.horaStr || 'Ahora'}</span>
            </div>
          </div>
        </div>
      )}

      {toast.kind === 'standard' && (
        <div className={`bg-white border shadow-[0_8px_24px_rgba(15,23,42,0.1)] rounded-2xl p-3.5 text-slate-800 flex items-start gap-2.5 ${
          toast.type === 'alert' ? 'border-red-200' : toast.type === 'success' ? 'border-[#AED6F1]' : 'border-slate-200/80'
        }`}>
          <div className="flex-1 min-w-0">
            {toast.title && <h5 className="text-xs font-semibold text-slate-900">{toast.title}</h5>}
            <p className="text-xs text-slate-600 font-normal leading-relaxed">{toast.text}</p>
          </div>
          <button onClick={handleClose} className="text-slate-400 hover:text-slate-600 text-xs font-medium px-1 rounded-full hover:bg-slate-100 cursor-pointer">✕</button>
        </div>
      )}
    </div>
  );
}
