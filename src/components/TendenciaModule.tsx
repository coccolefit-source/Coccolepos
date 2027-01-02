/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Venta, Producto } from '../types';
import { formatMoney } from '../utils/metrics';
import {
  TrendingUp,
  BarChart3,
  Filter,
  Calendar,
  DollarSign,
  Boxes,
  Check,
  Search,
  Download,
  RefreshCw,
  AlertTriangle,
  Layers,
  PieChart
} from 'lucide-react';
import { getLocalDateString } from '../lib/supabaseClient';

interface TendenciaModuleProps {
  ventasRegistradas: Venta[];
  productosCatalogo: Producto[];
}

export default function TendenciaModule({
  ventasRegistradas = [],
  productosCatalogo = []
}: TendenciaModuleProps) {
  // Estado para el filtro de productos (Permite seleccionar múltiples productos o 'todos')
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(['todos']);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);

  // Estado para tipo de métrica a mostrar en la gráfica
  const [activeMetric, setActiveMetric] = useState<'ventas' | 'utilidad' | 'cantidades'>('ventas');

  // Estado para agrupación temporal
  const [groupingType, setGroupingType] = useState<'semanal' | 'mensual' | 'diario'>('semanal');

  // Estado para rangos de fecha
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 6);
    return getLocalDateString(d);
  });
  const [endDate, setEndDate] = useState<string>(() => getLocalDateString());

  // Botones rápidos de fechas
  const handleQuickDateFilter = (type: '30d' | '20d' | 'ytd' | 'all') => {
    const now = new Date();
    const endStr = getLocalDateString(now);
    let startD = new Date();

    if (type === '30d') {
      startD.setDate(now.getDate() - 30);
    } else if (type === '20d') {
      startD.setDate(now.getDate() - 20);
    } else if (type === 'ytd') {
      startD = new Date(now.getFullYear(), 0, 1);
    } else if (type === 'all') {
      startD = new Date(2025, 0, 1); // Desde inicio histórico
    }
    setStartDate(getLocalDateString(startD));
    setEndDate(endStr);
  };

  // Filtrado y Agrupación de Datos de Transacciones
  const aggregatedData = useMemo(() => {
    // 1. Filtrar ventas por rango de fecha y estado completado
    const validSales = ventasRegistradas.filter(v => {
      if (v.estado === 'Anulada') return false;
      if (!v.fecha) return false;
      if (startDate && v.fecha < startDate) return false;
      if (endDate && v.fecha > endDate) return false;
      return true;
    });

    // 2. Agrupar por período temporal (Semanal, Mensual, Diario)
    const groupsMap = new Map<string, { label: string; ventas: number; utilidad: number; cantidades: number; sortKey: string }>();

    validSales.forEach(venta => {
      const fechaObj = new Date(venta.fecha + 'T00:00:00');
      if (isNaN(fechaObj.getTime())) return;

      let periodKey = '';
      let periodLabel = '';
      let sortKey = venta.fecha;

      if (groupingType === 'diario') {
        periodKey = venta.fecha;
        const rawWeekday = fechaObj.toLocaleString('es-CO', { weekday: 'long' });
        periodLabel = rawWeekday.charAt(0).toUpperCase() + rawWeekday.slice(1);
        sortKey = venta.fecha;
      } else if (groupingType === 'mensual') {
        const year = fechaObj.getFullYear();
        const month = fechaObj.getMonth();
        periodKey = `${year}-${String(month + 1).padStart(2, '0')}`;
        periodLabel = fechaObj.toLocaleString('es-CO', { month: 'short', year: '2-digit' });
        sortKey = periodKey;
      } else {
        // Semanal: calcular número de semana aproximado del año
        const startOfYear = new Date(fechaObj.getFullYear(), 0, 1);
        const days = Math.floor((fechaObj.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
        const weekNum = Math.ceil((days + startOfYear.getDay() + 1) / 7);
        periodKey = `${fechaObj.getFullYear()}-W${weekNum}`;
        periodLabel = `Semana ${weekNum}`;
        sortKey = `${fechaObj.getFullYear()}-${String(weekNum).padStart(2, '0')}`;
      }

      // Filtrar ítems de la venta según selección de productos
      let ventaVentas = 0;
      let ventaUtilidad = 0;
      let ventaCantidades = 0;

      (venta.productos_vendidos || []).forEach(item => {
        const matchesProduct =
          selectedProductIds.includes('todos') ||
          selectedProductIds.includes(item.producto_id || '') ||
          selectedProductIds.some(id => {
            const prodObj = productosCatalogo.find(p => p.id === id);
            return prodObj && (prodObj.nombre.toLowerCase() === item.nombre.toLowerCase() || prodObj.codigo === item.codigo);
          });

        if (matchesProduct) {
          const itemTotal = item.precio * item.cantidad;
          ventaVentas += itemTotal;
          ventaCantidades += item.cantidad;

          // Calcular costo unitario
          const catalogMatch = productosCatalogo.find(p => p.id === item.producto_id || p.nombre.toLowerCase() === item.nombre.toLowerCase());
          const costoUnit = catalogMatch?.precio_costo ?? (item.precio * 0.5); // Estimado 50% si no hay costo
          const itemUtilidad = (item.precio - costoUnit) * item.cantidad;
          ventaUtilidad += itemUtilidad;
        }
      });

      // Si no se filtró por productos específicos o la venta completa cumple
      if (selectedProductIds.includes('todos')) {
        ventaVentas = venta.total;
        ventaCantidades = (venta.productos_vendidos || []).reduce((acc, i) => acc + i.cantidad, 0);
        ventaUtilidad = (venta.productos_vendidos || []).reduce((acc, item) => {
          const catalogMatch = productosCatalogo.find(p => p.id === item.producto_id || p.nombre.toLowerCase() === item.nombre.toLowerCase());
          const costoUnit = catalogMatch?.precio_costo ?? (item.precio * 0.5);
          return acc + ((item.precio - costoUnit) * item.cantidad);
        }, 0);
      }

      if (ventaVentas > 0 || ventaCantidades > 0) {
        if (!groupsMap.has(periodKey)) {
          groupsMap.set(periodKey, { label: periodLabel, ventas: 0, utilidad: 0, cantidades: 0, sortKey });
        }
        const current = groupsMap.get(periodKey)!;
        current.ventas += ventaVentas;
        current.utilidad += ventaUtilidad;
        current.cantidades += ventaCantidades;
      }
    });

    const sortedGroups = Array.from(groupsMap.values()).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    return sortedGroups;
  }, [ventasRegistradas, productosCatalogo, selectedProductIds, groupingType, startDate, endDate]);

  // Cálculo de sumatoria y promedio del período
  const summaryMetrics = useMemo(() => {
    if (aggregatedData.length === 0) return { sum: 0, avg: 0 };
    let totalSum = 0;
    aggregatedData.forEach(item => {
      if (activeMetric === 'ventas') totalSum += item.ventas;
      else if (activeMetric === 'utilidad') totalSum += item.utilidad;
      else totalSum += item.cantidades;
    });
    const avg = totalSum / aggregatedData.length;
    return { sum: totalSum, avg };
  }, [aggregatedData, activeMetric]);

  // Selección de productos
  const toggleProductId = (id: string) => {
    if (id === 'todos') {
      setSelectedProductIds(['todos']);
      return;
    }
    setSelectedProductIds(prev => {
      const withoutTodos = prev.filter(i => i !== 'todos');
      if (withoutTodos.includes(id)) {
        const filtered = withoutTodos.filter(i => i !== id);
        return filtered.length === 0 ? ['todos'] : filtered;
      } else {
        return [...withoutTodos, id];
      }
    });
  };

  const filteredCatalogForSearch = useMemo(() => {
    if (!productSearchTerm.trim()) return productosCatalogo;
    const term = productSearchTerm.toLowerCase();
    return productosCatalogo.filter(p => p.nombre.toLowerCase().includes(term) || p.codigo.toLowerCase().includes(term));
  }, [productosCatalogo, productSearchTerm]);

  return (
    <div className="space-y-4 w-full">
      <div className="bg-white border border-slate-200 rounded-[8px] p-5 sm:p-6 space-y-5">
        {/* Cabecera y selector de periodo único arriba */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900 tracking-tight">Tendencias</h2>
          </div>

          {/* Selector de periodo rápido (pestañas subrayadas) + rango manual */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div className="flex items-center gap-4 border-b border-slate-200 overflow-x-auto no-scrollbar">
              {[
                { id: '20d' as const, label: '20 días' },
                { id: '30d' as const, label: '30 días' },
                { id: 'ytd' as const, label: 'Este año' },
                { id: 'all' as const, label: 'Todo' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleQuickDateFilter(opt.id)}
                  className="pb-2 text-[13px] font-medium whitespace-nowrap text-slate-500 hover:text-slate-900 border-b-2 border-transparent hover:border-[#4B9CD3] -mb-px transition-colors cursor-pointer"
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-[6px] bg-white text-xs text-slate-900 focus:outline-hidden focus:border-[#4B9CD3]"
              />
              <span>a</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-[6px] bg-white text-xs text-slate-900 focus:outline-hidden focus:border-[#4B9CD3]"
              />
            </div>
          </div>
        </div>

        {/* Pestañas de métrica, agrupación y filtro de productos */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
            {[
              { id: 'ventas' as const, label: 'Ventas' },
              { id: 'utilidad' as const, label: 'Utilidad' },
              { id: 'cantidades' as const, label: 'Cantidades' },
            ].map((m) => {
              const active = activeMetric === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMetric(m.id)}
                  className={`pb-2.5 text-[13px] whitespace-nowrap transition-colors border-b-2 -mb-[13px] cursor-pointer ${
                    active
                      ? 'border-[#4B9CD3] text-[#4B9CD3] font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-4">
              {[
                { id: 'semanal' as const, label: 'Semanal' },
                { id: 'mensual' as const, label: 'Mensual' },
                { id: 'diario' as const, label: 'Día de semana' },
              ].map((g) => {
                const active = groupingType === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGroupingType(g.id)}
                    className={`pb-1 text-[13px] whitespace-nowrap transition-colors border-b-2 cursor-pointer ${
                      active
                        ? 'border-[#4B9CD3] text-[#4B9CD3] font-semibold'
                        : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>

            {/* Selector Multiproducto Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowProductDropdown(!showProductDropdown)}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-[6px] text-xs font-medium text-slate-700 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>
                  {selectedProductIds.includes('todos')
                    ? 'Todos los productos'
                    : `${selectedProductIds.length} producto(s)`}
                </span>
                <span className="text-slate-400 text-[10px]">▼</span>
              </button>

              {showProductDropdown && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-[8px] shadow-xl z-30 p-3 space-y-2">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-700">Filtrar productos</span>
                    <button
                      type="button"
                      onClick={() => setSelectedProductIds(['todos'])}
                      className="text-xs text-[#4B9CD3] font-medium hover:underline cursor-pointer"
                    >
                      Todos
                    </button>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      placeholder="Buscar producto..."
                      value={productSearchTerm}
                      onChange={(e) => setProductSearchTerm(e.target.value)}
                      className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-200 rounded-[6px] bg-white"
                    />
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-0.5 divide-y divide-slate-100">
                    <div
                      onClick={() => toggleProductId('todos')}
                      className={`p-2 rounded-[6px] text-xs font-medium flex items-center justify-between cursor-pointer ${
                        selectedProductIds.includes('todos') ? 'text-[#4B9CD3] font-semibold' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span>Todos los productos</span>
                      {selectedProductIds.includes('todos') && <Check className="w-3.5 h-3.5" />}
                    </div>

                    {filteredCatalogForSearch.map(p => {
                      const isSelected = selectedProductIds.includes(p.id);
                      return (
                        <div
                          key={p.id}
                          onClick={() => toggleProductId(p.id)}
                          className={`p-2 rounded-[6px] text-xs flex items-center justify-between cursor-pointer ${
                            isSelected ? 'text-[#4B9CD3] font-semibold' : 'hover:bg-slate-50 text-slate-700 font-medium'
                          }`}
                        >
                          <div>
                            <span className="block">{p.nombre}</span>
                            <span className="text-[11px] text-slate-400">{formatMoney(p.precio)}</span>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sumatoria y promedio sin caja interna */}
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 py-1">
          <div className="pb-3 sm:pb-0 sm:pr-6">
            <p className="text-[13px] text-slate-500">
              {activeMetric === 'ventas'
                ? 'Total vendido en el periodo'
                : activeMetric === 'utilidad'
                  ? 'Utilidad total en el periodo'
                  : 'Unidades vendidas en el periodo'}
            </p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
              {activeMetric === 'cantidades'
                ? `${summaryMetrics.sum.toLocaleString('es-CO')} unidades`
                : formatMoney(summaryMetrics.sum)}
            </p>
          </div>
          <div className="pt-3 sm:pt-0 sm:pl-6">
            <p className="text-[13px] text-slate-500">Promedio por periodo</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
              {activeMetric === 'cantidades'
                ? `${Math.round(summaryMetrics.avg).toLocaleString('es-CO')} unidades`
                : formatMoney(summaryMetrics.avg)}
            </p>
          </div>
        </div>

        {/* GRÁFICA VECTORIAL (SVG) directa sin tarjeta anidada ni bordes punteados */}
        <div className="w-full pt-2">
          {aggregatedData.length === 0 ? (
            <p className="py-12 text-center text-[14px] text-slate-500">
              No hay datos para este periodo.
            </p>
          ) : (
            <div className="relative w-full overflow-x-auto">
              <div className="min-w-[640px] h-[340px] relative flex flex-col justify-between pt-6 pb-8 px-4">
                {/* Líneas de cuadrícula horizontales sólidas y sutiles */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none py-8 px-4">
                  {[0, 1, 2, 3, 4].map(idx => (
                    <div key={idx} className="w-full border-b border-slate-100"></div>
                  ))}
                </div>

                {/* SVG Gráfico Vectorial */}
                {(() => {
                  const values = aggregatedData.map(d => activeMetric === 'ventas' ? d.ventas : activeMetric === 'utilidad' ? d.utilidad : d.cantidades);
                  const maxVal = Math.max(...values, 10);
                  const minVal = 0;
                  const range = maxVal - minVal || 1;

                  const points = aggregatedData.map((d, index) => {
                    const val = activeMetric === 'ventas' ? d.ventas : activeMetric === 'utilidad' ? d.utilidad : d.cantidades;
                    const xPercent = (index / (aggregatedData.length - 1 || 1)) * 100;
                    const yPercent = 100 - ((val - minVal) / range) * 80 - 10;
                    return { x: xPercent, y: yPercent, val, label: d.label };
                  });

                  const pathString = points.reduce((acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x}% ${p.y}%`, '');

                  return (
                    <div className="relative w-full h-full">
                      <svg className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#4B9CD3" stopOpacity="0.18" />
                            <stop offset="100%" stopColor="#4B9CD3" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>

                        <path
                          d={`${pathString} L 100% 100% L 0% 100% Z`}
                          fill="url(#chartGradient)"
                        />

                        <path
                          d={pathString}
                          fill="none"
                          stroke="#4B9CD3"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>

                      {/* Puntos de datos y etiquetas con fuente principal */}
                      <div className="absolute inset-0 flex justify-between items-center pointer-events-none px-2">
                        {points.map((p, idx) => (
                          <div
                            key={idx}
                            className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group pointer-events-auto cursor-pointer"
                            style={{ left: `${p.x}%`, top: `${p.y}%` }}
                          >
                            <div className="mb-1.5">
                              <span className="px-1.5 py-0.5 bg-white border border-slate-200 text-slate-800 text-[11px] font-semibold rounded-[4px] whitespace-nowrap tabular-nums">
                                {activeMetric === 'cantidades' ? `${p.val.toLocaleString('es-CO')} uds` : formatMoney(p.val)}
                              </span>
                            </div>

                            <div className="w-3 h-3 rounded-full bg-white border-2 border-[#4B9CD3] group-hover:bg-[#4B9CD3] transition-colors"></div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Eje X: Etiquetas de período */}
                <div className="flex justify-between items-center pt-3 border-t border-slate-200 text-xs font-medium text-slate-500">
                  {aggregatedData.map((d, idx) => (
                    <span key={idx} className="text-center truncate px-1">
                      {d.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
