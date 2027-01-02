/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Gasto, Usuario, Venta, getResumenPagosVentas } from '../types';
import { DollarSign, Plus, Trash2, Calendar, Filter, X, ShoppingCart, Wallet } from 'lucide-react';
import { formatMoney } from '../utils/metrics';
import { getLocalDateString } from '../lib/supabaseClient';

interface GastosModuleProps {
  gastos: Gasto[];
  ventasRegistradas?: Venta[];
  currentUser: Usuario;
  onSaveGasto: (gasto: Omit<Gasto, 'id'> & { id?: string }) => void;
  onDeleteGasto: (id: string) => void;
}

export type TipoFiltroGastos = 'hoy' | 'ayer' | 'semana' | 'quincena' | 'mes' | 'rango' | 'todos';

export default function GastosModule({ gastos, ventasRegistradas = [], currentUser, onSaveGasto, onDeleteGasto }: GastosModuleProps) {
  const [fecha, setFecha] = useState<string>(getLocalDateString());
  const [descripcion, setDescripcion] = useState<string>('');
  const [categoria, setCategoria] = useState<Gasto['categoria']>('Insumos');
  const [monto, setMonto] = useState<string>('');
  const [metodoPago, setMetodoPago] = useState<string>('Efectivo');
  const [formError, setFormError] = useState<string | null>(null);

  const isEmployee = currentUser.rol !== 'admin';
  const hoyStr = getLocalDateString();
  const [tipoFiltro, setTipoFiltro] = useState<TipoFiltroGastos>('hoy');
  const [mostrarFiltroFechas, setMostrarFiltroFechas] = useState<boolean>(false);
  const [fechaInicio, setFechaInicio] = useState<string>(hoyStr);
  const [fechaFin, setFechaFin] = useState<string>(hoyStr);

  // Cálculo de fechas de referencia
  const dYesterday = new Date();
  dYesterday.setDate(dYesterday.getDate() - 1);
  const ayerStr = getLocalDateString(dYesterday);

  const dSemana = new Date();
  dSemana.setDate(dSemana.getDate() - 6);
  const semanaInicioStr = getLocalDateString(dSemana);

  const dQuincena = new Date();
  dQuincena.setDate(dQuincena.getDate() - 14);
  const quincenaInicioStr = getLocalDateString(dQuincena);

  const dMes = new Date();
  dMes.setDate(1);
  const mesInicioStr = getLocalDateString(dMes);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descripcion.trim() || !monto || Number(monto) <= 0) {
      setFormError('Por favor completa la descripción y un monto válido mayor a 0.');
      return;
    }

    setFormError(null);
    onSaveGasto({
      fecha: isEmployee ? hoyStr : fecha,
      descripcion: descripcion.trim(),
      categoria,
      monto: Number(monto),
      metodo_pago: metodoPago,
      registrado_por: currentUser.nombre || 'Colaborador',
      usuario_id: currentUser.id
    });

    setDescripcion('');
    setMonto('');
  };

  // Si es empleado, restringir visibilidad estrictamente a sus propios gastos registrados hoy
  const currentUserNombreNorm = (currentUser.nombre || '').trim().toLowerCase();
  const gastosVisibles = isEmployee
    ? gastos.filter(g => {
        if (g.fecha !== hoyStr) return false;
        if (g.usuario_id) {
          return g.usuario_id === currentUser.id;
        }
        return (g.registrado_por || '').trim().toLowerCase() === currentUserNombreNorm;
      })
    : gastos;

  const gastosFiltrados = isEmployee
    ? gastosVisibles
    : gastosVisibles.filter(g => {
        if (!g.fecha) return true;
        if (tipoFiltro === 'hoy') {
          return g.fecha === hoyStr;
        }
        if (tipoFiltro === 'ayer') {
          return g.fecha === ayerStr;
        }
        if (tipoFiltro === 'semana') {
          return g.fecha >= semanaInicioStr && g.fecha <= hoyStr;
        }
        if (tipoFiltro === 'quincena') {
          return g.fecha >= quincenaInicioStr && g.fecha <= hoyStr;
        }
        if (tipoFiltro === 'mes') {
          return g.fecha >= mesInicioStr && g.fecha <= hoyStr;
        }
        if (tipoFiltro === 'rango') {
          if (fechaInicio && g.fecha < fechaInicio) return false;
          if (fechaFin && g.fecha > fechaFin) return false;
          return true;
        }
        return true; // 'todos'
      });

  const getTituloFiltro = () => {
    switch (tipoFiltro) {
      case 'hoy': return 'Hoy';
      case 'ayer': return `Ayer (${ayerStr})`;
      case 'semana': return `Esta Semana (${semanaInicioStr} al ${hoyStr})`;
      case 'quincena': return `Quincena (${quincenaInicioStr} al ${hoyStr})`;
      case 'mes': return `Este Mes (${mesInicioStr} al ${hoyStr})`;
      case 'rango': return `Rango (${fechaInicio} al ${fechaFin})`;
      case 'todos': return 'Historial Completo';
      default: return 'Hoy';
    }
  };

  // Cálculos de Ventas del Día y Balance
  const ventasActivas = (ventasRegistradas || []).filter(v => v.estado !== 'Anulada');
  const ventasHoy = ventasActivas.filter(v => !v.fecha || v.fecha === hoyStr);
  const totalVentasHoy = ventasHoy.reduce((acc, curr) => acc + (Number(curr.total) || 0), 0);

  // Desglose exacto por método de pago de las ventas del día (incluyendo pagos divididos y tarjetas regalo)
  const resumenHoy = getResumenPagosVentas(ventasHoy);
  const ventasHoyEfectivo = resumenHoy.efectivo;
  const ventasHoyTarjeta = resumenHoy.tarjeta;
  const ventasHoyTransf = resumenHoy.transferencia;
  const ventasHoyRappi = resumenHoy.rappi;
  const ventasHoyRegalo = resumenHoy.tarjeta_regalo;

  const metodosVentasHoy = [
    { label: 'Efectivo', total: ventasHoyEfectivo, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { label: 'Tarjeta', total: ventasHoyTarjeta, color: 'bg-blue-50 text-blue-700 border-blue-200' },
    { label: 'Transferencia', total: ventasHoyTransf, color: 'bg-purple-50 text-purple-700 border-purple-200' },
    { label: 'Rappi', total: ventasHoyRappi, color: 'bg-amber-50 text-amber-700 border-amber-200' },
    ...(ventasHoyRegalo > 0 ? [{ label: 'T. Regalo', total: ventasHoyRegalo, color: 'bg-pink-50 text-pink-700 border-pink-200' }] : [])
  ];

  const ventasFiltradas = ventasActivas.filter(v => {
    if (!v.fecha) return true;
    if (tipoFiltro === 'hoy') return v.fecha === hoyStr;
    if (tipoFiltro === 'ayer') return v.fecha === ayerStr;
    if (tipoFiltro === 'semana') return v.fecha >= semanaInicioStr && v.fecha <= hoyStr;
    if (tipoFiltro === 'quincena') return v.fecha >= quincenaInicioStr && v.fecha <= hoyStr;
    if (tipoFiltro === 'mes') return v.fecha >= mesInicioStr && v.fecha <= hoyStr;
    if (tipoFiltro === 'rango') {
      if (fechaInicio && v.fecha < fechaInicio) return false;
      if (fechaFin && v.fecha > fechaFin) return false;
      return true;
    }
    return true;
  });
  const totalVentasFiltradas = ventasFiltradas.reduce((acc, curr) => acc + (Number(curr.total) || 0), 0);

  const totalGastosFiltrados = gastosFiltrados.reduce((acc, curr) => acc + (Number(curr.monto) || 0), 0);
  const gastosHoyVisibles = gastosVisibles.filter(g => g.fecha === hoyStr);
  const totalHoy = gastosHoyVisibles.reduce((acc, curr) => acc + (Number(curr.monto) || 0), 0);
  const balanceHoy = totalVentasHoy - totalHoy;

  return (
    <div className="space-y-5 w-full max-w-7xl mx-auto">
      {/* Selector único de periodo arriba (solo administrador) */}
      {!isEmployee && (
        <div className="bg-white border border-slate-200 rounded-[8px] px-5 pt-4 pb-3 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Gastos y balance</h2>
            <div className="flex items-center gap-5 overflow-x-auto no-scrollbar border-b border-slate-200 sm:border-b-0">
              {[
                { id: 'hoy' as const, label: 'Hoy' },
                { id: 'ayer' as const, label: 'Ayer', btnId: 'btn-filtro-ayer' },
                { id: 'semana' as const, label: 'Semana', btnId: 'btn-filtro-semana' },
                { id: 'quincena' as const, label: 'Quincena', btnId: 'btn-filtro-quincena' },
                { id: 'mes' as const, label: 'Mes', btnId: 'btn-filtro-mes' },
                { id: 'todos' as const, label: 'Todos' },
              ].map((tab) => {
                const active = tipoFiltro === tab.id && !mostrarFiltroFechas;
                return (
                  <button
                    key={tab.id}
                    id={tab.btnId}
                    type="button"
                    onClick={() => {
                      setTipoFiltro(tab.id);
                      setMostrarFiltroFechas(false);
                    }}
                    className={`pb-2 text-[13px] whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#4B9CD3] text-[#4B9CD3] font-semibold'
                        : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
              <button
                type="button"
                id="btn-filtro-fechas"
                onClick={() => setMostrarFiltroFechas(prev => !prev)}
                className={`pb-2 text-[13px] whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  mostrarFiltroFechas || tipoFiltro === 'rango'
                    ? 'border-[#4B9CD3] text-[#4B9CD3] font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
                }`}
              >
                Fechas
              </button>
            </div>
          </div>

          {mostrarFiltroFechas && (
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-600">Desde</label>
                <input
                  type="date"
                  value={fechaInicio}
                  onChange={e => {
                    setFechaInicio(e.target.value);
                    setTipoFiltro('rango');
                  }}
                  className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-[6px] bg-white text-slate-900 focus:outline-hidden focus:border-[#4B9CD3] cursor-pointer"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-600">Hasta</label>
                <input
                  type="date"
                  value={fechaFin}
                  onChange={e => {
                    setFechaFin(e.target.value);
                    setTipoFiltro('rango');
                  }}
                  className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-[6px] bg-white text-slate-900 focus:outline-hidden focus:border-[#4B9CD3] cursor-pointer"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setFechaInicio(hoyStr);
                  setFechaFin(hoyStr);
                  setTipoFiltro('hoy');
                  setMostrarFiltroFechas(false);
                }}
                className="text-xs text-slate-500 hover:text-red-600 underline font-medium ml-auto flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" />
                Reiniciar a hoy
              </button>
            </div>
          )}
        </div>
      )}

      {/* Resumen financiero unificado en un solo bloque blanco sin cajas ni iconos en cuadritos */}
      <div className="bg-white border border-slate-200 rounded-[8px] p-5 space-y-4">
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isEmployee ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} divide-y sm:divide-y-0 sm:divide-x divide-slate-200`}>
          {/* KPI 1: TOTAL DE VENTAS DEL DÍA */}
          <div id="kpi-ventas-del-dia" className="py-3 sm:py-0 sm:pr-5">
            <p className="text-[13px] text-slate-500">Ventas del día</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">{formatMoney(totalVentasHoy)}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {ventasHoy.length} {ventasHoy.length === 1 ? 'venta' : 'ventas'} hoy
            </p>
          </div>

          {/* KPI 2: TOTAL DE GASTOS DEL DÍA */}
          <div id="kpi-gastos-del-dia" className="py-3 sm:py-0 sm:px-5">
            <p className="text-[13px] text-slate-500">
              {isEmployee ? 'Mis gastos de hoy' : 'Gastos del día'}
            </p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">{formatMoney(totalHoy)}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {gastosHoyVisibles.length} {gastosHoyVisibles.length === 1 ? 'gasto' : 'gastos'} hoy
            </p>
          </div>

          {/* KPI 3: BALANCE NETO DEL DÍA */}
          <div id="kpi-balance-del-dia" className="py-3 sm:py-0 sm:px-5">
            <p className="text-[13px] text-slate-500">Balance neto del día</p>
            <p className={`text-2xl font-bold tabular-nums mt-0.5 ${balanceHoy > 0 ? 'text-emerald-600' : balanceHoy < 0 ? 'text-red-600' : 'text-slate-900'}`}>
              {formatMoney(balanceHoy)}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEmployee ? 'Ventas menos tus gastos' : 'Ventas menos gastos de hoy'}
            </p>
          </div>

          {/* KPI 4: TOTAL GASTOS FILTRADOS (Solo Administrador) */}
          {!isEmployee && (
            <div id="kpi-gastos-filtrados" className="py-3 sm:py-0 sm:pl-5">
              <p className="text-[13px] text-slate-500">Gastos en periodo</p>
              <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">{formatMoney(totalGastosFiltrados)}</p>
              <p className="text-xs text-slate-500 mt-0.5 truncate" title={getTituloFiltro()}>
                {getTituloFiltro()} ({gastosFiltrados.length})
              </p>
            </div>
          )}
        </div>

        {/* Medios de pago del día en fila de texto separada por líneas finas */}
        <div className="pt-3 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          {metodosVentasHoy.map((m, idx) => (
            <div key={m.label} className={`${idx === 0 ? 'sm:pr-4' : 'sm:px-4'} py-1.5 sm:py-0`}>
              <span className="text-[13px] text-slate-500 block">{m.label}</span>
              <span className="text-base font-semibold text-slate-900 tabular-nums">{formatMoney(m.total)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Formulario Registrar Gasto */}
        <div className="bg-white border border-slate-200 rounded-[8px] p-5">
          <h3 className="font-semibold text-base text-slate-900 mb-4">Registrar gasto</h3>
          {formError && (
            <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded-[6px] text-xs font-medium text-red-700">
              {formError}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Fecha</label>
              <input
                type="date"
                value={isEmployee ? hoyStr : fecha}
                onChange={e => {
                  if (!isEmployee) setFecha(e.target.value);
                }}
                readOnly={isEmployee}
                disabled={isEmployee}
                className="w-full text-[13px] px-3 py-2 border border-slate-200 rounded-[6px] focus:outline-hidden focus:border-[#4B9CD3] bg-white disabled:bg-slate-50 disabled:text-slate-600 h-9"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Descripción</label>
              <input
                type="text"
                placeholder="Ej. Compra de limones, servicio de gas..."
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
                className="w-full text-[13px] px-3 py-2 border border-slate-200 rounded-[6px] focus:outline-hidden focus:border-[#4B9CD3] bg-white h-9"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Categoría</label>
              <select
                value={categoria}
                onChange={e => setCategoria(e.target.value as any)}
                className="w-full text-[13px] px-3 py-2 border border-slate-200 rounded-[6px] focus:outline-hidden focus:border-[#4B9CD3] bg-white h-9"
              >
                <option value="Insumos">Insumos y materia prima</option>
                <option value="Servicios">Servicios (luz, agua, internet)</option>
                <option value="Mantenimiento">Mantenimiento y equipos</option>
                <option value="Personal">Personal y adelantos</option>
                <option value="Otros">Otros gastos operativos</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Monto (COP)</label>
              <input
                type="number"
                step="1"
                placeholder="0"
                value={monto}
                onChange={e => setMonto(e.target.value)}
                className="w-full text-[13px] px-3 py-2 border border-slate-200 rounded-[6px] focus:outline-hidden focus:border-[#4B9CD3] bg-white h-9 font-semibold text-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Método de pago</label>
              <select
                value={metodoPago}
                onChange={e => setMetodoPago(e.target.value)}
                className="w-full text-[13px] px-3 py-2 border border-slate-200 rounded-[6px] focus:outline-hidden focus:border-[#4B9CD3] bg-white h-9"
              >
                <option value="Efectivo">Efectivo (caja)</option>
                <option value="Tarjeta">Tarjeta / POS</option>
                <option value="Transferencia">Transferencia bancaria</option>
                <option value="Caja Menor">Caja menor</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full bg-[#4B9CD3] hover:bg-[#3A82B4] text-white text-[13px] font-semibold py-2 px-4 rounded-[6px] transition-colors h-10 cursor-pointer flex items-center justify-center gap-2 mt-2"
            >
              <Plus className="w-4 h-4" />
              Guardar gasto
            </button>
          </form>
        </div>

        {/* Listado / Tabla de Gastos */}
        <div className="bg-white border border-slate-200 rounded-[8px] p-5 lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
            <h3 className="font-semibold text-base text-slate-900">
              {isEmployee ? 'Mis gastos de hoy' : 'Historial de gastos'}
            </h3>
            <span className="text-xs text-slate-500">
              {isEmployee ? `Hoy (${hoyStr})` : getTituloFiltro()}
            </span>
          </div>

          <div className="flex-1 overflow-x-auto">
            {gastosFiltrados.length === 0 ? (
              <p className="text-center py-12 text-[14px] text-slate-500">
                {isEmployee
                  ? 'No has registrado gastos hoy.'
                  : 'No hay gastos registrados para este periodo.'}
              </p>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 font-medium">
                    <th className="py-2.5 px-2.5">Fecha</th>
                    <th className="py-2.5 px-2.5">Descripción</th>
                    <th className="py-2.5 px-2.5">Categoría</th>
                    <th className="py-2.5 px-2.5 text-right">Monto</th>
                    <th className="py-2.5 px-2.5">Pago</th>
                    <th className="py-2.5 px-2.5">Registrado por</th>
                    <th className="py-2.5 px-2.5 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px] text-slate-700">
                  {gastosFiltrados.map(g => (
                    <tr key={g.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-2.5 text-slate-500 whitespace-nowrap">{g.fecha}</td>
                      <td className="py-2.5 px-2.5 font-medium text-slate-900">{g.descripcion}</td>
                      <td className="py-2.5 px-2.5 text-slate-600">{g.categoria}</td>
                      <td className="py-2.5 px-2.5 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">{formatMoney(g.monto)}</td>
                      <td className="py-2.5 px-2.5 text-slate-600">{g.metodo_pago}</td>
                      <td className="py-2.5 px-2.5 text-slate-500">{g.registrado_por}</td>
                      <td className="py-2.5 px-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteGasto(g.id)}
                          className="text-slate-400 hover:text-red-600 p-1 rounded-[6px] transition-colors cursor-pointer"
                          title="Eliminar gasto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
