import { getLocalDateString } from '../lib/supabaseClient';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Tarea, ProductoPromocion, RegistroVenta } from '../types';
import { getGlobalMetrics } from '../utils/metrics';
import { BarChart3, PieChart, TrendingUp, CheckCircle, Clock, AlertCircle, Sparkles } from 'lucide-react';

interface AnalyticsPanelProps {
  tareas: Tarea[];
  ventas: RegistroVenta[];
  productos: ProductoPromocion[];
  filtro: 'diario' | 'semanal' | 'mensual';
  setFiltro: (filtro: 'diario' | 'semanal' | 'mensual') => void;
  renderMode?: 'progress' | 'impulse' | 'all';
}

export default function AnalyticsPanel({
  tareas,
  ventas,
  productos,
  filtro,
  setFiltro,
  renderMode = 'all',
}: AnalyticsPanelProps) {
  const metrics = getGlobalMetrics(tareas, ventas, productos, filtro);
  const [activeChartTab, setActiveChartTab] = useState<'status' | 'sales'>('status');

  // Calcular las proporciones para el gráfico de dona (Task status distribution)
  const totalTasks = metrics.tareasTotales;
  const completedPct = totalTasks > 0 ? (metrics.tareasCompletadas / totalTasks) * 100 : 0;
  const inProgressPct = totalTasks > 0 ? (metrics.tareasEnProgreso / totalTasks) * 100 : 0;
  const pendingPct = totalTasks > 0 ? (metrics.tareasPendientes / totalTasks) * 100 : 0;

  // Parámetros para círculo SVG de dona
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  
  // Calcular offsets para dbiujar secciones continuas en la dona
  const completedOffset = circumference - (completedPct / 100) * circumference;
  const inProgressOffset = circumference - (inProgressPct / 100) * circumference;
  const pendingOffset = circumference - (pendingPct / 100) * circumference;

  // Agrupar ventas por producto para el gráfico de barras
  const salesByProduct = productos.map(prod => {
    const totalSold = ventas
      .filter(v => v.producto_id === prod.id && (
        filtro === 'diario' ? v.fecha === getLocalDateString() : true
      ))
      .reduce((sum, v) => sum + v.unidades_contadas, 0);
    return {
      nombre: prod.nombre_producto,
      vendido: totalSold,
      meta: filtro === 'diario' ? prod.meta_diaria_unidades : prod.meta_diaria_unidades * 6,
    };
  });

  const maxVal = Math.max(...salesByProduct.map(s => Math.max(s.vendido, s.meta, 1)));

  return (
    <>
      {/* 1. VISUALIZACIÓN DE PROGRESO */}
      {(renderMode === 'all' || renderMode === 'progress') && (
        <div id="analytics-progress-card" className="w-full rounded-[8px] border border-slate-200 bg-white p-5 font-sans">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            {/* Izquierda: Título y pestañas subrayadas */}
            <div className="w-full lg:w-1/4 space-y-3">
              <h2 className="text-base font-semibold text-slate-900">Progreso operativo</h2>

              <div className="flex items-center gap-5 border-b border-slate-200">
                <button
                  id="chart-tab-status"
                  type="button"
                  onClick={() => setActiveChartTab('status')}
                  className={`pb-2 text-[13px] border-b-2 -mb-px transition-colors cursor-pointer ${
                    activeChartTab === 'status'
                      ? 'border-[#4B9CD3] text-[#4B9CD3] font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
                  }`}
                >
                  Tareas
                </button>
                <button
                  id="chart-tab-sales"
                  type="button"
                  onClick={() => setActiveChartTab('sales')}
                  className={`pb-2 text-[13px] border-b-2 -mb-px transition-colors cursor-pointer ${
                    activeChartTab === 'sales'
                      ? 'border-[#4B9CD3] text-[#4B9CD3] font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
                  }`}
                >
                  Ventas sugeridas
                </button>
              </div>
            </div>

            {/* Centro: Gráfico de dona */}
            <div className="flex items-center justify-center shrink-0">
              {activeChartTab === 'status' ? (
                <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r={radius} fill="transparent" stroke="#E2E8F0" strokeWidth="10" />
                    {completedPct > 0 && (
                      <circle
                        cx="60"
                        cy="60"
                        r={radius}
                        fill="transparent"
                        stroke="#4B9CD3"
                        strokeWidth="10"
                        strokeDasharray={circumference}
                        strokeDashoffset={completedOffset}
                        strokeLinecap="round"
                        className="transition-all duration-500 ease-out"
                      />
                    )}
                    {inProgressPct > 0 && (
                      <circle
                        cx="60"
                        cy="60"
                        r={radius}
                        fill="transparent"
                        stroke="#94A3B8"
                        strokeWidth="10"
                        strokeDasharray={circumference}
                        strokeDashoffset={completedOffset + circumference - inProgressOffset}
                        strokeLinecap="round"
                        className="transition-all duration-500 ease-out"
                      />
                    )}
                  </svg>
                  <div className="absolute text-center flex flex-col items-center">
                    <span className="text-xl font-bold text-slate-900 tabular-nums">
                      {metrics.tareasCompletadas}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      de {totalTasks}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r={radius} fill="transparent" stroke="#E2E8F0" strokeWidth="10" />
                    <circle
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="transparent"
                      stroke="#4B9CD3"
                      strokeWidth="10"
                      strokeDasharray={circumference}
                      strokeDashoffset={circumference - (Math.min(completedPct || 70, 100) / 100) * circumference}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute text-center">
                    <span className="text-lg font-bold text-slate-900 tabular-nums">{Math.round(completedPct || 70)}%</span>
                    <p className="text-[11px] text-slate-500 leading-none mt-0.5">Meta</p>
                  </div>
                </div>
              )}
            </div>

            {/* Derecha: Desglose sin cajas anidadas */}
            <div className="flex-1 w-full lg:pl-6 lg:border-l lg:border-slate-200 space-y-3">
              {activeChartTab === 'status' ? (
                <div className="grid grid-cols-3 divide-x divide-slate-200">
                  <div className="pr-4">
                    <p className="text-[13px] text-slate-500">Completadas</p>
                    <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{metrics.tareasCompletadas}</p>
                    <p className="text-xs text-slate-500">{Math.round(completedPct)}%</p>
                  </div>
                  <div className="px-4">
                    <p className="text-[13px] text-slate-500">En proceso</p>
                    <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{metrics.tareasEnProgreso}</p>
                    <p className="text-xs text-slate-500">{Math.round(inProgressPct)}%</p>
                  </div>
                  <div className="pl-4">
                    <p className="text-[13px] text-slate-500">Pendientes</p>
                    <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">{metrics.tareasPendientes}</p>
                    <p className="text-xs text-slate-500">{Math.round(pendingPct)}%</p>
                  </div>
                </div>
              ) : salesByProduct.length === 0 ? (
                <p className="text-[14px] text-slate-500 py-4">No hay productos sugeridos registrados.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {salesByProduct.map((item, idx) => {
                    const soldPct = Math.min((item.vendido / item.meta) * 100, 100);
                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-medium text-slate-900 truncate">{item.nombre}</span>
                          <span className="text-slate-500 tabular-nums">{item.vendido}/{item.meta}</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#4B9CD3] rounded-full" style={{ width: `${soldPct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. IMPULSO OPERATIVO */}
      {(renderMode === 'all' || renderMode === 'impulse') && (
        <div id="analytics-impulse-card" className="w-full rounded-[8px] border border-slate-200 bg-white p-5 font-sans">
          <div className="mb-4 pb-3 border-b border-slate-200">
            <h4 className="text-base font-semibold text-slate-900">Notas operativas</h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            <div className="pb-4 md:pb-0 md:pr-6">
              <p className="font-semibold text-slate-900 text-sm">Venta cruzada</p>
              <p className="text-slate-600 mt-1 text-[13px] leading-relaxed">
                Ofrecer la adición proteica aumenta el ticket promedio en un 18%. Incentiva esta opción en bebidas y bowls desde caja y cocina.
              </p>
            </div>

            <div className="pt-4 md:pt-0 md:pl-6">
              <p className="font-semibold text-slate-900 text-sm">Eficiencia en cocina</p>
              <p className="text-slate-600 mt-1 text-[13px] leading-relaxed">
                El tiempo de sanitización y preparación inicial promedia 18 min frente a un estimado de 20 min.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
