import { getLocalDateString } from '../lib/supabaseClient';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Usuario, Tarea, RegistroVenta, Fichaje, ProductoPromocion, Venta, RankingWeights, DEFAULT_RANKING_WEIGHTS } from '../types';
import { calculateLeaderboard, formatMoney, formatAreaLabel } from '../utils/metrics';
import { Trophy, Medal, ChevronDown, ChevronUp, Sliders } from 'lucide-react';

interface LeaderboardProps {
  usuarios: Usuario[];
  tareas: Tarea[];
  ventas: RegistroVenta[];
  fichajes: Fichaje[];
  productos: ProductoPromocion[];
  filtro: 'diario' | 'semanal' | 'mensual';
  onFiltroChange?: (filtro: 'diario' | 'semanal' | 'mensual') => void;
  posVentas?: Venta[];
  rankingWeights?: RankingWeights;
  hidePeriodSelector?: boolean;
}

export default function Leaderboard({
  usuarios,
  tareas,
  ventas,
  fichajes,
  productos,
  filtro,
  onFiltroChange,
  posVentas = [],
  rankingWeights = DEFAULT_RANKING_WEIGHTS,
  hidePeriodSelector = false,
}: LeaderboardProps) {
  const [localFiltro, setLocalFiltro] = useState<'diario' | 'semanal' | 'mensual'>(filtro);
  const [showConfigModal, setShowConfigModal] = useState<boolean>(false);
  const [expandedEmployeeId, setExpandedEmployeeId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<string>(getLocalDateString(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)));
  const [endDate, setEndDate] = useState<string>(getLocalDateString());
  const [useCustomRange, setUseCustomRange] = useState<boolean>(false);

  const activeFiltro = onFiltroChange ? filtro : localFiltro;

  const handleFiltroSelect = (f: 'diario' | 'semanal' | 'mensual') => {
    setLocalFiltro(f);
    setUseCustomRange(false);
    if (onFiltroChange) {
      onFiltroChange(f);
    }
  };

  // Calcular leaderboard según el filtro activo y ponderación
  const leaderboardData = calculateLeaderboard(
    usuarios,
    tareas,
    ventas,
    fichajes,
    productos,
    activeFiltro,
    getLocalDateString(),
    posVentas,
    rankingWeights,
    useCustomRange ? startDate : undefined,
    useCustomRange ? endDate : undefined
  );

  const top3 = leaderboardData.slice(0, 3);
  const weights = rankingWeights || DEFAULT_RANKING_WEIGHTS;

  return (
    <div id="leaderboard-module" className="w-full rounded-[8px] border border-slate-200 bg-white p-5 font-sans space-y-5">
      {/* Cabecera */}
      <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h2 className="text-base font-semibold text-slate-900">Ranking del equipo</h2>

        <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
          {!hidePeriodSelector && (
            <div className="flex items-center gap-4">
              {(['diario', 'semanal', 'mensual'] as const).map((period) => {
                const active = activeFiltro === period;
                return (
                  <button
                    key={period}
                    type="button"
                    onClick={() => handleFiltroSelect(period)}
                    className={`pb-1 text-[13px] capitalize border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#4B9CD3] text-[#4B9CD3] font-semibold'
                        : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
                    }`}
                  >
                    {period}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowConfigModal(!showConfigModal)}
            className="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-[6px] text-xs font-medium transition-colors shrink-0 cursor-pointer"
            title="Ver criterios de puntuación"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Cómo se calculan los puntos</span>
          </button>
        </div>
      </div>

      {/* Filtro de rango personalizado sobre la tabla */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 text-xs">
        <label htmlFor="useCustomRangeCheck" className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            id="useCustomRangeCheck"
            checked={useCustomRange}
            onChange={(e) => setUseCustomRange(e.target.checked)}
            className="w-3.5 h-3.5 text-[#4B9CD3] rounded border-slate-300 focus:ring-[#4B9CD3]"
          />
          <span>Usar rango de fechas personalizado</span>
        </label>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-slate-500">Desde</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setUseCustomRange(true);
            }}
            className="px-2.5 py-1 bg-white border border-slate-200 rounded-[6px] text-xs text-slate-900 focus:outline-hidden focus:border-[#4B9CD3]"
          />
          <span className="text-slate-500">hasta</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setUseCustomRange(true);
            }}
            className="px-2.5 py-1 bg-white border border-slate-200 rounded-[6px] text-xs text-slate-900 focus:outline-hidden focus:border-[#4B9CD3]"
          />
          {useCustomRange && (
            <span className="text-xs text-emerald-700 font-medium">
              Activo: {startDate} a {endDate}
            </span>
          )}
        </div>
      </div>

      {/* Panel explicativo de ponderación (sin cajas anidadas de colores) */}
      {showConfigModal && (
        <div className="border-b border-slate-200 pb-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-900">
              Criterios de puntuación ({activeFiltro})
            </h3>
            <button
              type="button"
              onClick={() => setShowConfigModal(false)}
              className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Cerrar
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            {[
              { label: 'Ventas totales', pct: weights.ventas_monto_pct },
              { label: 'Cantidad de ventas', pct: weights.ventas_cantidad_pct },
              { label: 'Tareas cumplidas', pct: weights.tareas_cumplimiento_pct },
              { label: 'Captura clientes', pct: weights.captura_clientes_pct },
              { label: 'Ventas sugeridas', pct: weights.ventas_sugeridas_pct },
              { label: 'Puntualidad', pct: weights.puntualidad_fichaje_pct },
            ].map((c, idx) => (
              <div key={c.label} className={`${idx === 0 ? 'sm:pr-3' : 'sm:px-3'} py-1.5 sm:py-0`}>
                <span className="text-xs text-slate-500 block">{c.label}</span>
                <span className="text-sm font-semibold text-slate-900 tabular-nums">{c.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lado Izquierdo: Top 3 separado por líneas finas */}
        <div className="lg:col-span-4 lg:pr-6 lg:border-r lg:border-slate-200 space-y-2">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider pb-2 border-b border-slate-200">
            Top 3 ({activeFiltro})
          </h3>
          {top3.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {top3.map((item, idx) => {
                const pos = idx + 1;
                return (
                  <div key={item.usuario.id} className="flex items-center gap-3 py-3">
                    <span className="text-xs font-semibold text-slate-500 w-5 text-center shrink-0">
                      #{pos}
                    </span>
                    <img
                      src={item.usuario.foto_avatar}
                      alt={item.usuario.nombre}
                      className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0 leading-tight flex-1">
                      <p className="font-semibold text-slate-900 truncate text-[13px]">{item.usuario.nombre}</p>
                      <p className="text-xs text-slate-500">{formatAreaLabel(item.usuario.area_preferida)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-slate-900 font-semibold text-[13px] tabular-nums">{item.puntosTotales} pts</p>
                      <p className="text-xs text-slate-500 tabular-nums">{item.porcentajeEficiencia}% Eficiencia</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[14px] text-center text-slate-500 py-8">
              No hay datos para este periodo.
            </p>
          )}
        </div>

        {/* Lado Derecho: Tabla de posiciones */}
        <div className="lg:col-span-8 overflow-x-auto">
          {leaderboardData.length === 0 ? (
            <p className="text-[14px] text-center text-slate-500 py-10">
              No hay datos de rendimiento para este periodo.
            </p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 font-medium">
                  <th className="py-2.5 px-2.5 text-center w-12">Pos.</th>
                  <th className="py-2.5 px-2.5">Colaborador</th>
                  <th className="py-2.5 px-2.5 text-center">Tareas</th>
                  <th className="py-2.5 px-2.5 text-center">Ventas sugeridas</th>
                  <th className="py-2.5 px-2.5 text-center">Fichaje</th>
                  <th className="py-2.5 px-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {leaderboardData.map((item, index) => {
                  const isExpanded = expandedEmployeeId === item.usuario.id;

                  return (
                    <React.Fragment key={item.usuario.id}>
                      <tr
                        id={`leaderboard-row-${item.usuario.id}`}
                        onClick={() => setExpandedEmployeeId(isExpanded ? null : item.usuario.id)}
                        className="hover:bg-slate-50 transition-colors cursor-pointer"
                        title="Clic para ver desglose de puntos"
                      >
                        <td className="py-3 px-2.5 text-center">
                          <div className="flex justify-center items-center">
                            {index === 0 && <Trophy className="w-4 h-4 text-amber-500" />}
                            {index === 1 && <Medal className="w-4 h-4 text-slate-400" />}
                            {index === 2 && <Medal className="w-4 h-4 text-orange-500" />}
                            {index >= 3 && <span className="font-medium text-slate-500">{index + 1}</span>}
                          </div>
                        </td>

                        <td className="py-3 px-2.5">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={item.usuario.foto_avatar}
                              alt={item.usuario.nombre}
                              className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <p className="font-medium text-slate-900 flex items-center gap-1">
                                {item.usuario.nombre}
                                {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                              </p>
                              <p className="text-xs text-slate-500">{formatAreaLabel(item.usuario.area_preferida)}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-2.5 text-center">
                          <div className="inline-flex flex-col items-center">
                            <span className="font-semibold text-slate-900 tabular-nums">+{item.puntosTareas} pts</span>
                            <span className="text-xs text-slate-500">
                              {item.tareasCompletadas}/{item.tareasTotales} ({item.porcentajeEficiencia}% Eficiencia)
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-2.5 text-center">
                          <div className="inline-flex flex-col items-center">
                            <span className="font-semibold text-slate-900 tabular-nums">+{item.puntosVentas} pts</span>
                            <span className="text-xs text-slate-500">
                              {item.ventasSugeridas} sugeridas
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-2.5 text-center">
                          <div className="inline-flex flex-col items-center">
                            <span className="font-semibold text-slate-900 tabular-nums">+{item.puntosFichaje} pts</span>
                            <span className="text-xs text-slate-500">
                              {item.fichajesPuntualesCount || 0} puntuales
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-2.5 text-right">
                          <span className="font-bold text-slate-900 tabular-nums">
                            {item.puntosTotales} pts
                          </span>
                        </td>
                      </tr>

                      {/* Desglose expandible plano */}
                      {isExpanded && (
                        <tr className="bg-slate-50/60 border-b border-slate-200">
                          <td colSpan={6} className="p-4 text-xs text-slate-600 space-y-3">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                              <p className="font-semibold text-slate-900">
                                Desglose de puntos de {item.usuario.nombre} ({activeFiltro})
                              </p>
                              <span className="font-bold text-slate-900 tabular-nums">
                                Total: {item.puntosTotales} pts
                              </span>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                              <div>
                                <span className="text-slate-500 block">Ventas totales</span>
                                <span className="font-semibold text-slate-900 tabular-nums">
                                  {formatMoney(item.montoVentasTotal || 0)} (+{item.puntosMonto || 0} pts)
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Cantidad de ventas</span>
                                <span className="font-semibold text-slate-900 tabular-nums">
                                  {item.cantidadVentasTotal || 0} {(item.cantidadVentasTotal || 0) === 1 ? 'venta' : 'ventas'} (+{item.puntosCantidad || 0} pts)
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Tareas</span>
                                <span className="font-semibold text-slate-900 tabular-nums">
                                  {item.tareasCompletadas}/{item.tareasTotales} ({item.porcentajeEficiencia}% Eficiencia, +{item.puntosTareas} pts)
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Captura de clientes</span>
                                <span className="font-semibold text-slate-900 tabular-nums">
                                  {item.capturaClientesPct || 100}% (+{item.puntosCaptura || 0} pts)
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Ventas sugeridas</span>
                                <span className="font-semibold text-slate-900 tabular-nums">
                                  {item.ventasSugeridas} unidades (+{item.puntosVentas} pts)
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Puntualidad</span>
                                <span className="font-semibold text-slate-900 tabular-nums">
                                  {item.fichajesPuntualesCount || 0} puntuales ({item.puntualidadPct || 100}%, +{item.puntosFichaje} pts)
                                </span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
