/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Tarea, ProductoPromocion, RegistroVenta, Fichaje, Usuario, Venta, RankingWeights, DEFAULT_RANKING_WEIGHTS } from '../types';

export interface EmployeeScore {
  usuario: Usuario;
  tareasCompletadas: number;
  tareasTotales: number;
  ventasSugeridas: number;
  puntosFichaje: number;
  puntosVentas: number;
  puntosTareas: number;
  puntosMonto?: number;
  puntosCantidad?: number;
  puntosCaptura?: number;
  puntosTotales: number;
  porcentajeEficiencia: number;
  montoVentasTotal?: number;
  cantidadVentasTotal?: number;
  fichajesPuntualesCount?: number;
  fichajesTotalesCount?: number;
  capturaClientesPct?: number;
  puntualidadPct?: number;
  desglosePesos?: {
    scoreMonto: number;
    scoreCant: number;
    scoreTareas: number;
    scoreCaptura: number;
    scorePuntualidad: number;
    scoreVentasSugeridas: number;
  };
}

// Auxiliar: parsear hora HH:MM a minutos desde las 00:00
export const parseTimeToMinutes = (timeStr?: string): number => {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

// Calcular duración real de una tarea en minutos
export const getTaskDurationMinutes = (tarea: Tarea): number => {
  if (!tarea.hora_inicio || !tarea.hora_fin) return 0;
  const start = parseTimeToMinutes(tarea.hora_inicio);
  const end = parseTimeToMinutes(tarea.hora_fin);
  return end - start;
};

export const getTodayLocal = (): string => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

/**
 * Calcula las puntuaciones del Leaderboard filtrado por tiempo (diario, semanal, mensual) y ponderaciones configurables
 */
export const calculateLeaderboard = (
  usuarios: Usuario[],
  tareas: Tarea[],
  ventas: RegistroVenta[],
  fichajes: Fichaje[],
  productos: ProductoPromocion[],
  filtro: 'diario' | 'semanal' | 'mensual',
  fechaReferencia: string = getTodayLocal(),
  posVentas: Venta[] = [],
  rankingWeights: RankingWeights = DEFAULT_RANKING_WEIGHTS,
  startDate?: string,
  endDate?: string
): EmployeeScore[] => {
  const refDate = new Date(fechaReferencia);

  // Filtrar datos según el periodo o rango de fechas personalizado
  const isInPeriod = (fechaStr: string): boolean => {
    if (!fechaStr) return false;
    const itemDateStr = fechaStr.split('T')[0];
    if (startDate && endDate) {
      return itemDateStr >= startDate && itemDateStr <= endDate;
    }
    const itemDate = new Date(fechaStr);
    if (isNaN(itemDate.getTime())) return false;

    if (filtro === 'diario') {
      return itemDateStr === fechaReferencia;
    } else if (filtro === 'semanal') {
      const diffTime = Math.abs(refDate.getTime() - itemDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7;
    } else {
      return (
        itemDate.getFullYear() === refDate.getFullYear() &&
        itemDate.getMonth() === refDate.getMonth()
      );
    }
  };

  const empleados = usuarios.filter((u) => u.rol === 'empleado');

  // Pre-calcular métricas absolutas por empleado
  const rawEmployeeMetrics = empleados.map((usr) => {
    // 1. Tareas de este usuario (soporta ID, Nombre exacto/case-insensitive, asignación general o unassigned)
    const tareasUsuario = (tareas || []).filter((t) => {
      if (!isInPeriod(t.fecha)) return false;

      const matchDirecto = t.asignado_a === usr.id ||
        t.asignado_a === usr.nombre ||
        (Boolean(t.asignado_a) && Boolean(usr.nombre) && t.asignado_a.toLowerCase() === usr.nombre.toLowerCase()) ||
        t.asignado_a === 'ALL' ||
        t.asignado_a === 'staff';
      if (matchDirecto) return true;

      const hayAsignadasAEseEmpleado = (tareas || []).some((x) =>
        isInPeriod(x.fecha) && (
          x.asignado_a === usr.id ||
          x.asignado_a === usr.nombre ||
          (Boolean(x.asignado_a) && Boolean(usr.nombre) && x.asignado_a.toLowerCase() === usr.nombre.toLowerCase())
        )
      );
      return !t.asignado_a && !hayAsignadasAEseEmpleado;
    });

    const completadas = tareasUsuario.filter((t) => t.estado === 'Completada');
    const tareasPct =
      tareasUsuario.length > 0
        ? Math.round((completadas.length / tareasUsuario.length) * 100)
        : 100;

    let puntosTareas = 0;
    completadas.forEach((t) => {
      puntosTareas += 25;
      if (t.hora_inicio && t.hora_fin) {
        const duracion = getTaskDurationMinutes(t);
        if (duracion > 0 && duracion <= t.tiempo_estimado_min) {
          puntosTareas += 10;
        }
      }
    });

    // 2. Ventas sugeridas
    const ventasUsuario = ventas.filter((v) => v.usuario_id === usr.id && isInPeriod(v.fecha));
    let ventasSugeridasCount = 0;
    let puntosVentas = 0;
    ventasUsuario.forEach((v) => {
      ventasSugeridasCount += v.unidades_contadas;
      const prod = productos.find((p) => p.id === v.producto_id);
      const puntosPorUnidad = prod ? prod.puntos_por_unidad : 5;
      puntosVentas += v.unidades_contadas * puntosPorUnidad;
    });

    // 3. Fichajes
    const fichajesUsuario = fichajes.filter((f) => f.usuario_id === usr.id && isInPeriod(f.fecha));
    let puntosFichaje = 0;
    let fichajesPuntuales = 0;
    fichajesUsuario.forEach((f) => {
      if (f.hora_entrada) {
        if (f.puntual) fichajesPuntuales += 1;
        puntosFichaje += f.puntual ? 30 : 10;
      }
    });
    const puntualidadPct =
      fichajesUsuario.length > 0
        ? Math.round((fichajesPuntuales / fichajesUsuario.length) * 100)
        : 100;

    // 4. Ventas POS (Monto $ y Cantidad)
    const posVentasEmp = posVentas.filter(
      (pv) =>
        (pv.vendedor_id === usr.id || pv.usuario_id === usr.id) &&
        isInPeriod(pv.fecha) &&
        pv.estado !== 'Anulada'
    );
    const montoTotal = posVentasEmp.reduce((acc, curr) => acc + (Number(curr.total) || 0), 0);
    const cantVentasTotal = posVentasEmp.length;

    // 5. Captura de clientes (Fidelización) - 0% si no hay ventas en el periodo
    const ventasConCliente = posVentasEmp.filter(
      (pv) => Boolean(pv.cliente_id) || Boolean(pv.cliente_telefono) || Boolean(pv.cliente_nombre)
    ).length;
    const capturaClientesPct =
      cantVentasTotal > 0 ? Math.round((ventasConCliente / cantVentasTotal) * 100) : 0;

    return {
      usr,
      tareasUsuario,
      completadas,
      tareasPct,
      puntosTareas,
      ventasSugeridasCount,
      puntosVentas,
      fichajesUsuario,
      fichajesPuntuales,
      puntosFichaje,
      puntualidadPct,
      montoTotal,
      cantVentasTotal,
      capturaClientesPct,
    };
  });

  // Determinar máximos del periodo para escalado relativo
  const maxMonto = Math.max(...rawEmployeeMetrics.map((m) => m.montoTotal), 0);
  const maxCant = Math.max(...rawEmployeeMetrics.map((m) => m.cantVentasTotal), 0);
  const maxVentasSugeridas = Math.max(...rawEmployeeMetrics.map((m) => m.ventasSugeridasCount), 0);

  return rawEmployeeMetrics
    .map((m) => {
      const scoreMonto = maxMonto > 0 ? Math.round((m.montoTotal / maxMonto) * 100) : 100;
      const scoreCant = maxCant > 0 ? Math.round((m.cantVentasTotal / maxCant) * 100) : 100;
      const scoreTareas = m.tareasPct;
      const scoreCaptura = m.capturaClientesPct;
      const scorePuntualidad = m.puntualidadPct;
      const scoreVentasSugeridas = maxVentasSugeridas > 0 ? Math.round((m.ventasSugeridasCount / maxVentasSugeridas) * 100) : 100;

      const weights = rankingWeights || DEFAULT_RANKING_WEIGHTS;

      const ventasConClienteCount = Math.round((m.capturaClientesPct / 100) * m.cantVentasTotal);

      // Calcular puntos para las 6 categorías según configuración global de rendimiento
      const puntosMonto = Math.round((m.montoTotal / 100) * (weights.ventas_monto_pct / 25));
      const puntosCantidad = Math.round((m.cantVentasTotal * 10) * (weights.ventas_cantidad_pct / 20));
      const puntosTareas = Math.round(m.puntosTareas * (weights.tareas_cumplimiento_pct / 20));
      const puntosCaptura = Math.round((ventasConClienteCount * 15) * (weights.captura_clientes_pct / 15));
      const puntosVentas = Math.round(m.puntosVentas * (weights.ventas_sugeridas_pct / 10));
      const puntosFichaje = Math.round(m.puntosFichaje * (weights.puntualidad_fichaje_pct / 10));

      const sumatoriaPuntos = puntosMonto + puntosCantidad + puntosTareas + puntosCaptura + puntosVentas + puntosFichaje;

      return {
        usuario: m.usr,
        tareasCompletadas: m.completadas.length,
        tareasTotales: m.tareasUsuario.length,
        ventasSugeridas: m.ventasSugeridasCount,
        puntosFichaje,
        puntosVentas,
        puntosTareas,
        puntosMonto,
        puntosCantidad,
        puntosCaptura,
        puntosTotales: sumatoriaPuntos,
        porcentajeEficiencia: m.tareasPct,
        montoVentasTotal: m.montoTotal,
        cantidadVentasTotal: m.cantVentasTotal,
        fichajesPuntualesCount: m.fichajesPuntuales,
        fichajesTotalesCount: m.fichajesUsuario.length,
        capturaClientesPct: m.capturaClientesPct,
        puntualidadPct: m.puntualidadPct,
        desglosePesos: {
          scoreMonto,
          scoreCant,
          scoreTareas,
          scoreCaptura,
          scorePuntualidad,
          scoreVentasSugeridas,
        },
      };
    })
    .sort((a, b) => b.puntosTotales - a.puntosTotales);
};


/**
 * Obtiene las métricas generales del negocio para un periodo
 */
export const getGlobalMetrics = (
  tareas: Tarea[],
  ventas: RegistroVenta[],
  productos: ProductoPromocion[],
  filtro: 'diario' | 'semanal' | 'mensual',
  fechaReferencia: string = getTodayLocal()
) => {
  const refDate = new Date(fechaReferencia);
  
  const isInPeriod = (fechaStr: string): boolean => {
    const itemDate = new Date(fechaStr);
    if (isNaN(itemDate.getTime())) return false;
    
    if (filtro === 'diario') {
      const targetStr = fechaReferencia.split('T')[0];
      const itemStr = fechaStr.split('T')[0];
      return itemStr === targetStr;
    } else if (filtro === 'semanal') {
      const diffTime = Math.abs(refDate.getTime() - itemDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7;
    } else {
      return itemDate.getFullYear() === refDate.getFullYear() && 
             itemDate.getMonth() === refDate.getMonth();
    }
  };

  // Filtrar tareas y calcular estados
  const tareasPeriodo = tareas.filter(t => isInPeriod(t.fecha));

  // Para evitar contar lotes duplicados en la jornada diaria (ej. 48 tareas cuando hoy son 24):
  let tareasEfectivas = tareasPeriodo;
  if (filtro === 'diario' && tareasPeriodo.length > 24) {
    const deduplicadasMap = new Map<string, Tarea>();
    tareasPeriodo.forEach(t => {
      const key = (t.titulo || '').trim().toLowerCase();
      const existing = deduplicadasMap.get(key);
      if (!existing) {
        deduplicadasMap.set(key, t);
      } else if (t.estado === 'Completada' && existing.estado !== 'Completada') {
        deduplicadasMap.set(key, t);
      }
    });
    if (deduplicadasMap.size > 0 && deduplicadasMap.size <= 24) {
      tareasEfectivas = Array.from(deduplicadasMap.values());
    }
  }

  const completadas = tareasEfectivas.filter(t => t.estado === 'Completada').length;
  const enProgreso = tareasEfectivas.filter(t => t.estado === 'En proceso').length;
  const pendientes = tareasEfectivas.filter(t => t.estado === 'Pendiente').length;

  // Filtrar ventas sugeridas
  const ventasPeriodo = ventas.filter(v => isInPeriod(v.fecha));
  const totalVentasSugeridas = ventasPeriodo.reduce((acc, curr) => acc + curr.unidades_contadas, 0);

  // Calcular meta acumulada de ventas para los productos del día/periodo
  // Si es diario, simplemente sumamos las metas de los productos de hoy.
  // Si es semanal/mensual estimamos o sumamos multiplicadores correspondientes.
  let metaVentasAcumulada = 0;
  if (filtro === 'diario') {
    metaVentasAcumulada = productos
      .filter(p => p.fecha === fechaReferencia)
      .reduce((acc, curr) => acc + curr.meta_diaria_unidades, 0);
  } else if (filtro === 'semanal') {
    // Estimación para 7 días
    const metaBase = productos.reduce((acc, curr) => acc + curr.meta_diaria_unidades, 0);
    metaVentasAcumulada = metaBase * 6; // Asumiendo 6 días de operación
  } else {
    // Estimación para el mes
    const metaBase = productos.reduce((acc, curr) => acc + curr.meta_diaria_unidades, 0);
    metaVentasAcumulada = metaBase * 24; // Asumiendo 24 días de operación
  }

  // Eficiencia de tiempo global
  const tareasConTiempo = tareasPeriodo.filter(t => t.estado === 'Completada' && t.hora_inicio && t.hora_fin);
  const getTiempoEstimadoMinOrFallback = (t: Tarea) => t.tiempo_estimado_min || 30;

  const aTiempoReal = tareasConTiempo.filter(t => {
    const duracion = getTaskDurationMinutes(t);
    return duracion > 0 && duracion <= getTiempoEstimadoMinOrFallback(t);
  }).length;

  const eficienciaTiempoGlobal = tareasConTiempo.length > 0
    ? Math.round((aTiempoReal / tareasConTiempo.length) * 100)
    : 85; // Default representativo si no hay datos

  return {
    tareasTotales: tareasPeriodo.length,
    tareasCompletadas: completadas,
    tareasEnProgreso: enProgreso,
    tareasPendientes: pendientes,
    totalVentasSugeridas,
    metaVentasAcumulada: metaVentasAcumulada || 40,
    eficienciaTiempoGlobal,
    porcentajeTareasCompletadas: tareasPeriodo.length > 0 
      ? Math.round((completadas / tareasPeriodo.length) * 100) 
      : 0
  };
};

const copCurrencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

/**
 * Formatea cantidades numéricas en pesos colombianos sin decimales y con punto de miles.
 * Ejemplos:
 * 335100 -> "$335.100"
 * 0 -> "$0"
 */
export const formatMoney = (amount: number | string | null | undefined): string => {
  const num = typeof amount === 'number' ? amount : (amount ? parseFloat(String(amount)) : 0);
  if (isNaN(num)) return '$0';
  return copCurrencyFormatter.format(Math.round(num)).replace(/\$\s+/g, '$');
};

/**
 * Convierte el área de trabajo a un texto corto y limpio sin emojis (Caja, Cocina, Empaque, Limpieza).
 */
export const formatAreaLabel = (area?: string | null): string => {
  if (!area) return 'Cocina';
  const normalized = String(area)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .trim();
  const lower = normalized.toLowerCase();
  if (lower.includes('caja') || lower.includes('atención') || lower.includes('atencion')) return 'Caja';
  if (lower.includes('cocina') || lower.includes('preparación') || lower.includes('preparacion')) return 'Cocina';
  if (lower.includes('empaque') || lower.includes('despacho')) return 'Empaque';
  if (lower.includes('limpieza') || lower.includes('aseo')) return 'Limpieza';
  return normalized || 'Cocina';
};
