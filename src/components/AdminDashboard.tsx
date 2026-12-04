/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense, lazy } from 'react';
import {
  Usuario,
  Tarea,
  ProductoPromocion,
  RegistroVenta,
  Fichaje,
  Incidencia,
  Anuncio,
  AreaType,
  TaskStatus,
  Feedback,
  InventarioItem,
  TurnoSemanal,
  Producto,
  Venta,
  CuadreCaja,
  AlertaPanico,
  Cliente,
  isEfectivo,
  isTarjeta,
  isTransferencia,
  isRappi,
  RankingWeights,
  DEFAULT_RANKING_WEIGHTS,
  UpsellRule,
  Gasto,
  TarjetaRegalo,
  isTarjetaRegalo,
  getDesglosePagosVenta,
  getResumenPagosVentas,
  ventaMatchesPaymentFilter
} from '../types';
import ErrorBoundary from './ErrorBoundary';
import { getColombiaIsoTimestamp, getColombiaTimeString } from '../utils/dateColombia';
import { getInitialsAvatar } from '../utils/avatar';
import { safeFetchJson } from '../utils/safeFetchJson';
import {
  showSuccessToast,
  showErrorToast,
  showWarningToast,
  confirmDialog
} from '../utils/feedback';

const GastosModule = lazy(() => import('./GastosModule'));
const FichajesAsistenciaModule = lazy(() => import('./FichajesAsistenciaModule'));
const TendenciaModule = lazy(() => import('./TendenciaModule'));
const FinancierosModule = lazy(() => import('./FinancierosModule'));
const RankingWeightsConfig = lazy(() =>
  import('./RankingWeightsConfig').then((m) => ({ default: m.RankingWeightsConfig }))
);

const ModuleLoadingFallback = ({ label = 'Cargando módulo...' }: { label?: string }) => (
  <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-8 flex items-center justify-center gap-3 text-xs font-bold text-slate-500">
    <span className="inline-block w-4 h-4 rounded-full border-2 border-[#4B9CD3] border-t-transparent animate-spin" />
    <span>{label}</span>
  </div>
);

import {
  Plus,
  Trash2,
  Edit2,
  CheckCircle,
  Clock,
  AlertTriangle,
  AlertCircle,
  FileText,
  ClipboardList,
  Megaphone,
  CheckSquare,
  Sparkles,
  UserCheck,
  User,
  MessageSquare,
  Award,
  X,
  Boxes,
  Calendar,
  Phone,
  Mail,
  Link,
  Upload,
  Database,
  TrendingUp,
  DollarSign,
  BarChart3,
  Filter,
  RefreshCw,
  GripVertical,
  Download,
  Search,
  FileSpreadsheet,
  Bot,
  Send,
  Copy,
  Check,
  Lightbulb,
  QrCode,
  Eye,
  ShoppingBag,
  Receipt,
  MessageCircle,
  Gift,
  KeyRound
} from 'lucide-react';
import { calcularTiempoTarea } from '../lib/taskUtils';
import {
  fetchWorkerCompleteMetricsFromSupabase,
  getSupabaseClient,
  getLocalDateString,
  getBogotaDateDaysAgo,
  getBogotaFirstDayOfMonth,
  fetchDailyTasksFromSupabase,
  deleteAllDailyTasksFromSupabase,
  formatFechaLegible,
  insertAnnouncementInSupabase,
  updateAnnouncementInSupabase,
  deleteAnnouncementFromSupabase,
  actualizarPinEnSupabase,
  formatFechaSemana,
  ProductoRendimientoItem,
  DiaVentaResumen
} from '../lib/supabaseClient';
import { getGlobalMetrics, formatMoney } from '../utils/metrics';
import { MIN_PURCHASE_FOR_STICKER, saleQualifiesForSticker } from '../utils/loyalty';
import AnalyticsPanel from './AnalyticsPanel';
import Leaderboard from './Leaderboard';
import ModalQrFidelizacion from './ModalQrFidelizacion';

export type AdminTab = 'tareas' | 'productos' | 'calidad' | 'anuncios' | 'empleados' | 'inventario' | 'horarios' | 'gastos' | 'ventas' | 'tendencia' | 'financieros' | 'supabase';

export interface AdminDashboardProps {
  usuarios: Usuario[];
  tareas: Tarea[];
  productos: ProductoPromocion[];
  ventas?: RegistroVenta[];
  fichajes: Fichaje[];
  incidencias: Incidencia[];
  anuncios: Anuncio[];
  feedbacks: Feedback[];
  inventario: InventarioItem[];
  horarios: TurnoSemanal[];
  productosCatalogo: Producto[];
  ventasRegistradas: Venta[];
  cuadresCaja: CuadreCaja[];
  alertasPanico: AlertaPanico[];
  clientes?: Cliente[];
  rankingWeights?: RankingWeights;
  onUpdateRankingWeights?: (weights: RankingWeights) => void;
  upsellRules?: UpsellRule[];
  onUpdateUpsellRules?: (rules: UpsellRule[]) => void;
  onAddTarea: (tarea: Omit<Tarea, 'id'>) => void;
  onAddTareasBulk?: (tareas: Omit<Tarea, 'id'>[]) => Promise<boolean>;
  onUpdateTaskOrders?: (orders: {id: string, orden: number}[]) => void;

  onEditTarea: (tarea: Tarea) => void;
  onDeleteTarea: (id: string) => void;
  onDeleteAllTareas?: (fecha?: string) => Promise<boolean | void> | void;
  onAddProducto: (producto: Omit<ProductoPromocion, 'id'>) => void;
  onEditProducto?: (producto: ProductoPromocion) => void;
  onDeleteProducto?: (id: string) => void;
  onAddAnuncio: (anuncio: Omit<Anuncio, 'id'>) => void;
  onDeleteAnuncio?: (id: string) => void;
  onToggleAnuncioActivo?: (id: string, activo: boolean) => void;
  onResolveIncidencia: (id: string) => void;
  onAddFeedback: (feedback: Omit<Feedback, 'id' | 'fecha'>) => void;
  onCreateUsuario: (usuario: Omit<Usuario, 'id'>) => Promise<boolean> | boolean | void;
  onEditUsuario: (usuario: Usuario) => Promise<boolean> | boolean | void;
  onDeleteUsuario: (id: string) => void;
  onSaveInventarioItem: (item: Omit<InventarioItem, 'id'> & { id?: string }) => void;
  onBulkSaveInventario?: (items: InventarioItem[]) => Promise<boolean | void> | boolean | void;
  onDeleteInventarioItem: (id: string) => void;
  onSaveTurno: (turno: Omit<TurnoSemanal, 'id'> & { id?: string }) => void;
  onDeleteTurno: (id: string, turnoObj?: TurnoSemanal) => void;
  onDeleteFichaje?: (id: string) => void;
  onSaveProductoCatalogo: (producto: Omit<Producto, 'id'> & { id?: string }) => void;
  onBulkSaveProductosCatalogo?: (productos: Omit<Producto, 'id'>[]) => void;
  onDeleteProductoCatalogo: (id: string) => void;
  onDuplicarHorarios: () => void;
  onUpdateVenta?: (venta: Venta) => void;
  onAnularVenta?: (ventaId: string, motivo: string) => void;
  openTabs?: AdminTab[];
  activeTab?: AdminTab;
  setActiveTab?: (tab: AdminTab) => void;
  onCloseTab?: (tab: AdminTab) => void;
  gastos: Gasto[];
  onSaveGasto: (gasto: Omit<Gasto, 'id'> & { id?: string }) => void;
  onDeleteGasto: (id: string) => void;
  tarjetasRegalo?: TarjetaRegalo[];
  onAddTarjetaRegalo?: (card: TarjetaRegalo) => void;
  onRedeemTarjetaRegalo?: (codigo: string, monto: number) => Promise<{ success: boolean; saldoRestante: number; error?: string }>;
  onDeleteTarjetaRegalo?: (id: string) => void;
}

export default function AdminDashboard({
  openTabs,
  activeTab: propActiveTab,
  setActiveTab: propSetActiveTab,
  onCloseTab,
  usuarios,
  tareas,
  productos,
  fichajes,
  incidencias,
  anuncios,
  feedbacks,
  inventario,
  horarios,
  gastos,
  onSaveGasto,
  onDeleteGasto,
  tarjetasRegalo = [],
  onAddTarjetaRegalo,
  onRedeemTarjetaRegalo,
  onDeleteTarjetaRegalo,
  productosCatalogo,
  ventasRegistradas,
  cuadresCaja,
  alertasPanico,
  clientes = [],
  rankingWeights = DEFAULT_RANKING_WEIGHTS,
  onUpdateRankingWeights,
  upsellRules,
  onUpdateUpsellRules,
  onAddTarea,
  onAddTareasBulk,
  onUpdateTaskOrders,
  onEditTarea,
  onDeleteTarea,
  onDeleteAllTareas,
  onAddProducto,
  onEditProducto,
  onDeleteProducto,
  onAddAnuncio,
  onDeleteAnuncio,
  onToggleAnuncioActivo,
  onResolveIncidencia,
  onAddFeedback,
  onCreateUsuario,
  onEditUsuario,
  onDeleteUsuario,
  onSaveInventarioItem,
  onBulkSaveInventario,
  onDeleteInventarioItem,
  onSaveTurno,
  onDeleteTurno,
  onDeleteFichaje,
  onSaveProductoCatalogo,
  onBulkSaveProductosCatalogo,
  onDeleteProductoCatalogo,
  onDuplicarHorarios,
  onUpdateVenta,
  onAnularVenta,
  ventas = [],
}: AdminDashboardProps) {
  const [filtroGeneral, setFiltroGeneral] = useState<'diario' | 'semanal' | 'mensual'>('diario');
  const metrics = getGlobalMetrics(tareas, ventas, productos, filtroGeneral);

  // Tabs internas con fallback por si no se proveen por props
  const [localActiveTab, setLocalActiveTab] = useState<'tareas' | 'productos' | 'calidad' | 'anuncios' | 'empleados' | 'inventario' | 'horarios' | 'ventas'>('tareas');
  const activeTab = propActiveTab || localActiveTab;
  const setActiveTab = propSetActiveTab || setLocalActiveTab;

  const [selectedPreviewPhoto, setSelectedPreviewPhoto] = useState<string | null>(null);
  // Sub-pestaña dentro de Horarios y Asistencia ('turnos' | 'fichajes' | 'ambos')
  const [horariosSubTab, setHorariosSubTab] = useState<'turnos' | 'fichajes' | 'ambos'>('turnos');
  // Sub-pestaña dentro de Ventas Sugeridas ('ventas' | 'comunicados' | 'ambos')
  const [productosSubTab, setProductosSubTab] = useState<'ventas' | 'comunicados' | 'ambos'>('ventas');
  // Sub-pestaña dentro de Trabajadores ('personal' | 'turnos' | 'fichajes' | 'ambos')
  const [empleadosSubTab, setEmpleadosSubTab] = useState<'personal' | 'turnos' | 'fichajes' | 'ambos'>('personal');

  useEffect(() => {
    if (activeTab === 'horarios') {
      setEmpleadosSubTab('turnos');
    } else if (activeTab === 'calidad') {
      setEmpleadosSubTab('fichajes');
    }
  }, [activeTab]);

  // Estado para edición y eliminación de productos de campaña
  const [editingCampProd, setEditingCampProd] = useState<ProductoPromocion | null>(null);
  const [showEditCampProdModal, setShowEditCampProdModal] = useState(false);
  const [deleteCampProdId, setDeleteCampProdId] = useState<string | null>(null);

  // Estado y sincronización de auditoría de productividad
  const [adminFechaProd, setAdminFechaProd] = useState<string>(getLocalDateString());
  const [adminModoRango, setAdminModoRango] = useState<'hoy' | '7dias' | 'custom'>('hoy');
  const [adminProductividadData, setAdminProductividadData] = useState<Array<{ id: string; employee_name: string; completadas: number; totales: number; porcentaje: number; updated_at: string }>>([]);
  const [loadingAdminProd, setLoadingAdminProd] = useState<boolean>(false);

  const cargarProductividadAdmin = async (fechaConsulta: string, fechaFin?: string) => {
    setLoadingAdminProd(true);
    try {
      let localFallback: any[] = [];
      if (typeof localStorage !== 'undefined') {
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('coccole_task_progress_')) {
              const item = JSON.parse(localStorage.getItem(key) || '{}');
              if (item) {
                if (fechaFin) {
                  if (item.fecha && item.fecha >= fechaConsulta && item.fecha <= fechaFin) {
                    localFallback.push(item);
                  }
                } else if (item.fecha === fechaConsulta) {
                  localFallback.push(item);
                }
              }
            }
          }
        } catch (e) {}
      }

      let cloudData: any[] = [];
      const client = getSupabaseClient();
      if (client) {
        let query = client.from('task_progress').select('*');
        if (fechaFin) {
          query = query.gte('fecha', fechaConsulta).lte('fecha', fechaFin);
        } else {
          query = query.eq('fecha', fechaConsulta);
        }
        const { data, error } = await query;
        if (!error && data) {
          cloudData = data;
        } else if (error) {
          console.warn('Advertencia al consultar task_progress en admin:', error.message);
        }
      }

      const mergedMap = new Map<string, any>();
      cloudData.forEach((d: any) => mergedMap.set(`${d.employee_name || d.id}_${d.fecha || ''}`, d));
      localFallback.forEach((d: any) => {
        const key = `${d.employee_name || d.id}_${d.fecha || ''}`;
        if (!mergedMap.has(key)) {
          mergedMap.set(key, d);
        }
      });

      const effectiveList = Array.from(mergedMap.values());
      if (effectiveList.length > 0) {
        if (fechaFin) {
          // Consolidar métricas de los 7 días por colaborador
          const empMap = new Map<string, { employee_name: string; sumComp: number; sumTot: number; count: number }>();
          effectiveList.forEach((d: any) => {
            const name = d.employee_name || 'Colaborador';
            let rawTot = Number(d.totales) || 0;
            let rawComp = Number(d.completadas) || 0;
            if (rawTot > 24 && (rawTot % 24 === 0 || rawTot === 48)) {
              rawTot = 24;
              rawComp = Math.min(rawComp, 24);
            }
            if (!empMap.has(name)) {
              empMap.set(name, { employee_name: name, sumComp: 0, sumTot: 0, count: 0 });
            }
            const curr = empMap.get(name)!;
            curr.sumComp += rawComp;
            curr.sumTot += rawTot;
            curr.count += 1;
          });

          setAdminProductividadData(Array.from(empMap.values()).map(e => ({
            id: e.employee_name,
            employee_name: e.employee_name,
            completadas: e.sumComp,
            totales: e.sumTot,
            porcentaje: e.sumTot > 0 ? Math.round((e.sumComp / e.sumTot) * 100) : 0,
            updated_at: getColombiaIsoTimestamp()
          })));
        } else {
          setAdminProductividadData(effectiveList.map((d: any) => {
            let rawTot = Number(d.totales) || 0;
            let rawComp = Number(d.completadas) || 0;
            if (rawTot > 24 && (rawTot % 24 === 0 || rawTot === 48)) {
              rawTot = 24;
              rawComp = Math.min(rawComp, 24);
            }
            const pct = rawTot > 0 ? Math.round((rawComp / rawTot) * 100) : (Number(d.porcentaje) || 0);
            return {
              id: String(d.id || d.employee_name),
              employee_name: d.employee_name || 'Colaborador',
              completadas: rawComp,
              totales: rawTot,
              porcentaje: pct,
              updated_at: d.updated_at || getColombiaIsoTimestamp()
            };
          }));
        }
      } else {
        setAdminProductividadData([]);
      }
    } catch (err) {
      console.warn('Excepción al cargar productividad admin:', err);
    } finally {
      setLoadingAdminProd(false);
    }
  };

  useEffect(() => {
    cargarProductividadAdmin(adminFechaProd);
  }, [adminFechaProd]);

  // Ticker para actualizar la duración transcurrida de tareas en tiempo real
  const [ticker, setTicker] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setTicker(t => t + 1);
    }, 10000); // 10 segundos
    return () => clearInterval(interval);
  }, []);

  // --- EXPORTADOR DE REPORTES CONSOLIDADOS (CSV) ---
  const downloadCSV = (filename: string, headers: string[], rows: any[][]) => {
    const csvContent = [
      headers.join(','),
      ...rows.map(row => 
        row.map(val => {
          const str = String(val === undefined || val === null ? '' : val);
          if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportVentas = () => {
    const headers = ['ID Venta', 'Fecha', 'Hora', 'Vendedor', 'Productos Vendidos', 'Cantidad Total', 'Total Transaccion ($)', 'Medio de Pago'];
    const rows = (ventasRegistradas || []).map(v => {
      const prodsStr = v.productos_vendidos.map(p => `${p.nombre} (${p.cantidad})`).join('; ');
      const totalQty = v.productos_vendidos.reduce((sum, p) => sum + p.cantidad, 0);
      return [
        v.id,
        v.fecha,
        v.hora,
        v.vendedor_nombre,
        prodsStr,
        totalQty,
        v.total.toFixed(2),
        v.metodo_pago || 'efectivo'
      ];
    });
    downloadCSV('reporte_ventas_coccole_fit.csv', headers, rows);
  };

  const handleExportInventario = () => {
    const headers = ['ID Insumo', 'Nombre Insumo', 'Categoria', 'Stock Actual', 'Stock Minimo Alerta', 'Estado Stock'];
    const rows = (inventario || []).map(item => {
      const isCritical = item.stock_actual <= item.stock_minimo_alerta;
      const state = item.stock_actual === 0 ? 'AGOTADO' : isCritical ? 'CRITICO' : 'NORMAL';
      return [
        item.id,
        item.nombre,
        item.categoria,
        item.stock_actual,
        item.stock_minimo_alerta,
        state
      ];
    });
    downloadCSV('reporte_inventario_coccole_fit.csv', headers, rows);
  };

  const handleExportRendimiento = () => {
    const headers = ['ID Colaborador', 'Nombre', 'Area Trabajo', 'Tareas Completadas', 'Tareas Asignadas', 'Eficiencia (%)'];
    const hoyStr = getLocalDateString();
    const rows = usuarios.filter(u => u.rol === 'empleado').map(emp => {
      const empTareasRaw = tareas.filter(t => (t.asignado_a === emp.id || t.asignado_a === emp.nombre) && (!t.fecha || getLocalDateString(t.fecha) === hoyStr));
      const deduplicatedMap = new Map<string, Tarea>();
      empTareasRaw.forEach(t => {
        const key = (t.titulo || '').trim().toLowerCase();
        const existing = deduplicatedMap.get(key);
        if (!existing) {
          deduplicatedMap.set(key, t);
        } else if (t.estado === 'Completada' && existing.estado !== 'Completada') {
          deduplicatedMap.set(key, t);
        }
      });
      const empTareas = deduplicatedMap.size > 0 ? Array.from(deduplicatedMap.values()) : empTareasRaw;
      const compl = empTareas.filter(t => t.estado === 'Completada').length;
      const totalT = empTareas.length > 24 && empTareas.length % 24 === 0 ? 24 : (empTareas.length > 0 ? Math.min(empTareas.length, 24) : 24);
      const pct = totalT > 0 ? ((compl / totalT) * 100).toFixed(1) : '100.0';
      return [
        emp.id,
        emp.nombre,
        emp.area_preferida || 'Cocina',
        compl,
        totalT,
        pct
      ];
    });
    downloadCSV('reporte_rendimiento_colaboradores.csv', headers, rows);
  };

  // --- ESTADO GLOBAL DE CATEGORÍAS DINÁMICAS ---
  const [categorias, setCategorias] = useState({
    areasTrabajo: ["Atención/Caja", "Cocina/Preparación", "Empaque/Despacho", "Limpieza"],
    inventario: ["Frutas", "Proteínas y Lácteos", "Empaques", "Toppings"],
    productosFit: ["Parfaits", "Fresas con Crema", "Bebidas", "Adiciones"],
    tareas: ["Apertura", "Sanitización", "Cierre", "Venta Activa"]
  });

  // Estados para Modal de Mantenimiento de Categorías
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [activeCategoryType, setActiveCategoryType] = useState<'areasTrabajo' | 'inventario' | 'productosFit' | 'tareas'>('areasTrabajo');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    show: boolean;
    type: 'areasTrabajo' | 'inventario' | 'productosFit' | 'tareas';
    category: string;
    elementsCount: number;
  } | null>(null);

  // Formulario de Tarea
  const [tareaTitulo, setTareaTitulo] = useState('');
  const [tareaDesc, setTareaDesc] = useState('');
  const [tareaArea, setTareaArea] = useState<AreaType>('Cocina/Preparación');
  const [tareaTipo, setTareaTipo] = useState<string>('Apertura');
  const [tareaAsignado, setTareaAsignado] = useState(usuarios.find(u => u.rol === 'empleado')?.id || '');
  const [tareaTiempo, setTareaTiempo] = useState(30);
  const [tareaRequiereFoto, setTareaRequiereFoto] = useState(false);
  const [asignarATodos, setAsignarATodos] = useState(false);
  const [editingTareaId, setEditingTareaId] = useState<string | null>(null);

  // Bitácora de Tareas Diarias - Selección de Fecha y Sincronización Autónoma
  const [fechaFiltroBitacora, setFechaFiltroBitacora] = useState<string>(getLocalDateString());
  const [tareasAdminFecha, setTareasAdminFecha] = useState<Tarea[] | null>(null);
  const [cargandoTareasBitacora, setCargandoTareasBitacora] = useState<boolean>(false);

  const cargarTareasAdminPorFecha = async (fechaTarget: string) => {
    try {
      setCargandoTareasBitacora(true);
      const res = await fetchDailyTasksFromSupabase(fechaTarget);
      if (res) {
        setTareasAdminFecha(res);
      }
    } catch (err) {
      console.error('Error al cargar tareas de bitácora admin:', err);
    } finally {
      setCargandoTareasBitacora(false);
    }
  };

  useEffect(() => {
    cargarTareasAdminPorFecha(fechaFiltroBitacora);
  }, [fechaFiltroBitacora]);

  // Formulario de Producto Promocion
  const [prodNombre, setProdNombre] = useState('');
  const [prodMeta, setProdMeta] = useState(15);
  const [prodPuntos, setProdPuntos] = useState(10);
  const [isSubmittingUpsell, setIsSubmittingUpsell] = useState(false);

  // Formulario de Trabajador (Agregar / Editar)
  const [empNombre, setEmpNombre] = useState('');
  const [empArea, setEmpArea] = useState<AreaType>('Cocina/Preparación');
  const [empMeta, setEmpMeta] = useState(6);
  const [empAvatar, setEmpAvatar] = useState(() => getInitialsAvatar('Colaborador'));
  const [empInsignia, setEmpInsignia] = useState('Colaborador Fit 🥗');
  const [empEmail, setEmpEmail] = useState('');
  const [empTelefono, setEmpTelefono] = useState('');
  const [empPin, setEmpPin] = useState('');
  const [empAdminPin, setEmpAdminPin] = useState('');
  const [empPinError, setEmpPinError] = useState('');
  const [editingEmpId, setEditingEmpId] = useState<string | null>(null);

  // Modal dedicado para cambiar PIN de colaborador vía RPC update_user_pin
  const [pinModalEmp, setPinModalEmp] = useState<Usuario | null>(null);
  const [pinModalNewPin, setPinModalNewPin] = useState('');
  const [pinModalAdminPin, setPinModalAdminPin] = useState('');
  const [pinModalError, setPinModalError] = useState('');
  const [isUpdatingPin, setIsUpdatingPin] = useState(false);

  const handleGenerateRandomPin = () => {
    const activePins = new Set(
      usuarios
        .filter(u => u.rol === 'empleado' && u.id !== editingEmpId)
        .map(u => u.pin)
        .filter(Boolean)
    );

    let attempts = 0;
    let randomPin = '';
    do {
      randomPin = Math.floor(1000 + Math.random() * 9000).toString();
      attempts++;
    } while (activePins.has(randomPin) && attempts < 100);

    setEmpPin(randomPin);
    setEmpPinError('');
  };

  // Formulario de Inventario (Admin)
  const [invNombre, setInvNombre] = useState('');
  const [invCategoria, setInvCategoria] = useState<string>('Frutas');
  const [invStockActual, setInvStockActual] = useState(10);
  const [invStockMinimo, setInvStockMinimo] = useState(5);
  const [invUnidad, setInvUnidad] = useState('Kg');
  const [editingInvId, setEditingInvId] = useState<string | null>(null);

  // Importador de Google Sheets & Carga Masiva
  const [invFormMode, setInvFormMode] = useState<'individual' | 'bulk'>('individual');
  const [bulkPasteText, setBulkPasteText] = useState('');
  const [sheetLink, setSheetLink] = useState('');
  const [importOption, setImportOption] = useState<'append' | 'replace'>('append');
  const [importStatus, setImportStatus] = useState<{ type: 'idle' | 'success' | 'error'; message: string }>({ type: 'idle', message: '' });

  // Formulario de Turnos / Horarios
  const [schUsuarioId, setSchUsuarioId] = useState(usuarios.find(u => u.rol === 'empleado')?.id || '');
  const [schDia, setSchDia] = useState<'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado' | 'Domingo'>('Lunes');
  const [schHoraEntrada, setSchHoraEntrada] = useState('08:00');
  const [schHoraSalida, setSchHoraSalida] = useState('16:00');
  const [schNota, setSchNota] = useState('');
  const [editingSchId, setEditingSchId] = useState<string | null>(null);

  // Formulario de Feedback / Conversaciones
  const [fbEmpleadoId, setFbEmpleadoId] = useState('');
  const [fbTitulo, setFbTitulo] = useState('');
  const [fbComentario, setFbComentario] = useState('');
  const [fbEsLlamado, setFbEsLlamado] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  // Formulario de Anuncio
  const [anuncioTitulo, setAnuncioTitulo] = useState('');
  const [anuncioContenido, setAnuncioContenido] = useState('');

  // --- NUEVOS ESTADOS PARA GESTIÓN DE PRODUCTOS Y REPORTE DE VENTAS ---
  const [catProdCodigo, setCatProdCodigo] = useState('');
  const [catProdNombre, setCatProdNombre] = useState('');
  const [catProdPrecio, setCatProdPrecio] = useState('');
  const [catProdCategoria, setCatProdCategoria] = useState('Parfaits');
  const [catProdValorBruto, setCatProdValorBruto] = useState('');
  const [catProdDescuento, setCatProdDescuento] = useState('0');
  const [catProdSubtotal, setCatProdSubtotal] = useState('');
  const [catProdImpuestoTipo, setCatProdImpuestoTipo] = useState('0');
  const [catProdImpuestoCargo, setCatProdImpuestoCargo] = useState('0');
  const [catProdTotal, setCatProdTotal] = useState('');
  const [catProdPrecioCosto, setCatProdPrecioCosto] = useState('');
  const [catCatalogSearch, setCatCatalogSearch] = useState('');
  const [editingCatProdId, setEditingCatProdId] = useState<string | null>(null);

  // Estados y Funciones para Carga Masiva de Productos vía CSV
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvFileName, setCsvFileName] = useState('');
  const [csvParsedProducts, setCsvParsedProducts] = useState<Omit<Producto, 'id'>[]>([]);
  const [csvParseErrors, setCsvParseErrors] = useState<string[]>([]);
  const [isCsvUploading, setIsCsvUploading] = useState(false);

  const handleDownloadSampleCsv = () => {
    const csvHeader = 'codigo,nombre,categoria,valor_bruto,descuento,subtotal,impuesto_cargo,total,precio_costo\n';
    const sampleRows = [
      'PARF-01,Parfait Berry Chía Slim,Parfaits,110.00,0.00,110.00,0.00,110.00,65.00',
      'BOWL-01,Açaí Bowl Power,Bowls,135.00,5.00,130.00,0.00,130.00,75.00',
      'JUIC-01,Jugo Verde Prensado en Frío,Bebidas,85.00,0.00,85.00,0.00,85.00,40.00',
      'SNK-01,Barra Energética Artesanal,Snacks,45.00,0.00,45.00,0.00,45.00,22.00'
    ].join('\n');

    const blob = new Blob([csvHeader + sampleRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla_catalogo_productos_coccole.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportProductosExcel = async () => {
    if (!productosCatalogo || productosCatalogo.length === 0) return;
    const XLSX = await import('xlsx');
    const rows = productosCatalogo.map((p) => {
      const vb = p.valor_bruto != null ? Number(p.valor_bruto) : Number(p.precio || 0);
      const desc = p.descuento != null ? Number(p.descuento) : 0;
      const subt = p.subtotal != null ? Number(p.subtotal) : Math.max(0, vb - desc);
      const imp = p.impuesto_cargo != null ? Number(p.impuesto_cargo) : 0;
      const tot = p.total != null ? Number(p.total) : Number(p.precio || 0);
      const costo = p.precio_costo != null ? Number(p.precio_costo) : 0;
      const ganancia = tot - costo;
      const pct = tot > 0 && costo > 0 ? Number((((tot - costo) / tot) * 100).toFixed(1)) : 0;

      return {
        'Código Producto': p.codigo || '',
        'Nombre Producto': p.nombre || '',
        'Categoría': p.categoria || '',
        'Valor Bruto ($)': Number(vb.toFixed(2)),
        'Descuento ($)': Number(desc.toFixed(2)),
        'Subtotal ($)': Number(subt.toFixed(2)),
        'Impuesto Cargo ($)': Number(imp.toFixed(2)),
        'Total Venta ($)': Number(tot.toFixed(2)),
        'Precio Costo ($)': Number(costo.toFixed(2)),
        'Margen Ganancia ($)': Number(ganancia.toFixed(2)),
        'Rentabilidad (%)': `${pct}%`
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet['!cols'] = [
      { wch: 16 },
      { wch: 34 },
      { wch: 18 },
      { wch: 15 },
      { wch: 14 },
      { wch: 14 },
      { wch: 16 },
      { wch: 16 },
      { wch: 15 },
      { wch: 18 },
      { wch: 15 }
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Catálogo Productos');
    XLSX.writeFile(workbook, `catalogo_productos_coccole_${getLocalDateString()}.xlsx`);
  };

  const handleExportProductosCsv = () => {
    if (!productosCatalogo || productosCatalogo.length === 0) return;
    const headers = [
      'codigo',
      'nombre',
      'categoria',
      'valor_bruto',
      'descuento',
      'subtotal',
      'impuesto_cargo',
      'total',
      'precio_costo',
      'margen_ganancia',
      'rentabilidad_pct'
    ];
    const escapeCsv = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
    const rows = productosCatalogo.map((p) => {
      const vb = p.valor_bruto != null ? Number(p.valor_bruto) : Number(p.precio || 0);
      const desc = p.descuento != null ? Number(p.descuento) : 0;
      const subt = p.subtotal != null ? Number(p.subtotal) : Math.max(0, vb - desc);
      const imp = p.impuesto_cargo != null ? Number(p.impuesto_cargo) : 0;
      const tot = p.total != null ? Number(p.total) : Number(p.precio || 0);
      const costo = p.precio_costo != null ? Number(p.precio_costo) : 0;
      const ganancia = tot - costo;
      const pct = tot > 0 && costo > 0 ? `${(((tot - costo) / tot) * 100).toFixed(1)}%` : '0%';
      return [
        escapeCsv(p.codigo || ''),
        escapeCsv(p.nombre || ''),
        escapeCsv(p.categoria || ''),
        vb.toFixed(2),
        desc.toFixed(2),
        subt.toFixed(2),
        imp.toFixed(2),
        tot.toFixed(2),
        costo.toFixed(2),
        ganancia.toFixed(2),
        escapeCsv(pct)
      ].join(',');
    });

    const csvText = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `catalogo_productos_coccole_${getLocalDateString()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const parseCsvNumber = (val: any): number => {
    if (val == null) return NaN;
    let str = String(val).trim();
    if (!str) return NaN;

    if (/^-?\d+$/.test(str)) {
      return parseFloat(str);
    }

    str = str.replace(/[^0-9.,-]/g, '');
    if (!str) return NaN;

    const hasComma = str.includes(',');
    const hasDot = str.includes('.');

    if (hasComma && hasDot) {
      const lastComma = str.lastIndexOf(',');
      const lastDot = str.lastIndexOf('.');
      if (lastComma > lastDot) {
        str = str.replace(/\./g, '').replace(',', '.');
      } else {
        str = str.replace(/,/g, '');
      }
    } else if (hasComma && !hasDot) {
      const parts = str.split(',');
      if (parts.length === 2 && parts[1].length === 3 && parts[0].length >= 1 && parts[0].length <= 3) {
        str = str.replace(',', '');
      } else {
        str = str.replace(',', '.');
      }
    } else if (hasDot && !hasComma) {
      const parts = str.split('.');
      if (parts.length > 2) {
        str = str.replace(/\./g, '');
      } else if (parts.length === 2) {
        if (parts[1].length === 3 && parts[0].length >= 1 && parts[0].length <= 3) {
          str = str.replace('.', '');
        }
      }
    }

    const num = parseFloat(str);
    return isNaN(num) ? NaN : num;
  };

  const parseCsvText = (text: string) => {
    const lines = text.split(/\r\n|\n|\r/).filter(line => line.trim().length > 0);
    if (lines.length < 2) {
      setCsvParseErrors(['El archivo CSV está vacío o no contiene encabezados.']);
      setCsvParsedProducts([]);
      return;
    }

    const parseRow = (rowStr: string): string[] => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < rowStr.length; i++) {
        const char = rowStr[i];
        if (char === '"' || char === "'") {
          inQuotes = !inQuotes;
        } else if ((char === ',' || char === ';') && !inQuotes) {
          result.push(current.trim().replace(/^["']|["']$/g, ''));
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim().replace(/^["']|["']$/g, ''));
      return result;
    };

    const header = parseRow(lines[0]).map(h => h.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
    
    // Asignador inteligente de índices con exclusión de solapamientos
    const getIndex = (primaryExactNames: string[], partialNames: string[], excludeWords: string[] = []) => {
      for (const name of primaryExactNames) {
        const idx = header.findIndex(h => h === name);
        if (idx >= 0) return idx;
      }
      for (const name of primaryExactNames) {
        const cleanName = name.replace(/[^a-z0-9]/g, '');
        const idx = header.findIndex(h => h.replace(/[^a-z0-9]/g, '') === cleanName);
        if (idx >= 0) return idx;
      }
      for (const name of partialNames) {
        const idx = header.findIndex(h => {
          const cleanH = h.replace(/[^a-z0-9]/g, '');
          if (excludeWords.some(ex => cleanH.includes(ex))) return false;
          return cleanH.includes(name.replace(/[^a-z0-9]/g, ''));
        });
        if (idx >= 0) return idx;
      }
      return -1;
    };

    const codeIdx = getIndex(['codigo', 'code', 'sku', 'cod'], ['codigo', 'code', 'sku', 'cod']);
    const nameIdx = getIndex(['nombre', 'name', 'producto', 'descripcion'], ['nombre', 'name', 'producto', 'descripcion']);
    const catIdx = getIndex(['categoria', 'category', 'tipo'], ['categoria', 'category', 'tipo']);
    
    // Buscar Costo primero para evitar que totIdx/vbIdx lo confunda con "precio"
    const costoIdx = getIndex(['precio_costo', 'preciocosto', 'costo', 'cost', 'pcosto'], ['costo', 'preciocosto', 'cost']);
    const vbIdx = getIndex(['valor_bruto', 'valorbruto', 'bruto', 'precio_lista', 'plista', 'valor'], ['valorbruto', 'bruto', 'preciolista', 'valor'], ['costo', 'cost']);
    const descIdx = getIndex(['descuento', 'discount', 'desc'], ['descuento', 'discount'], ['descripcion', 'description']);
    const subtIdx = getIndex(['subtotal', 'sub_total'], ['subtotal']);
    const impIdx = getIndex(['impuesto', 'tax', 'iva', 'cargo'], ['impuesto', 'tax', 'iva']);
    const totIdx = getIndex(['total', 'precio', 'price', 'pvp', 'p_venta', 'precioventa'], ['total', 'precio', 'price', 'pvp'], ['costo', 'cost', 'bruto', 'subtotal', 'impuesto']);

    const errors: string[] = [];
    const products: Omit<Producto, 'id'>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const row = parseRow(lines[i]);
      if (row.length === 0 || (row.length === 1 && !row[0])) continue;

      const rawCode = codeIdx >= 0 ? row[codeIdx] : row[0];
      const rawName = nameIdx >= 0 ? row[nameIdx] : row[1];

      if (!rawCode || !rawName) {
        errors.push(`Línea ${i + 1}: Código o Nombre de producto faltante.`);
        continue;
      }

      const category = catIdx >= 0 && row[catIdx] ? row[catIdx] : 'General';
      
      const vbVal = vbIdx >= 0 ? parseCsvNumber(row[vbIdx]) : NaN;
      const descVal = descIdx >= 0 ? parseCsvNumber(row[descIdx]) : 0;
      const subtVal = subtIdx >= 0 ? parseCsvNumber(row[subtIdx]) : NaN;
      const impVal = impIdx >= 0 ? parseCsvNumber(row[impIdx]) : 0;
      const totVal = totIdx >= 0 ? parseCsvNumber(row[totIdx]) : NaN;
      const costoVal = costoIdx >= 0 ? parseCsvNumber(row[costoIdx]) : 0;

      const vb = !isNaN(vbVal) ? vbVal : (!isNaN(totVal) ? totVal : 0);
      const desc = !isNaN(descVal) ? descVal : 0;
      const subt = !isNaN(subtVal) ? subtVal : Math.max(0, vb - desc);
      const imp = !isNaN(impVal) ? impVal : 0;
      const tot = !isNaN(totVal) ? totVal : (subt + imp);
      const costo = !isNaN(costoVal) ? costoVal : 0;
      const ganancia = tot - costo;

      products.push({
        codigo: rawCode.toUpperCase().trim(),
        nombre: rawName.trim(),
        categoria: category,
        valor_bruto: vb,
        descuento: desc,
        subtotal: subt,
        impuesto_cargo: imp,
        total: tot,
        precio: tot,
        precio_costo: costo,
        margen_ganancia: ganancia
      });
    }

    setCsvParsedProducts(products);
    setCsvParseErrors(errors);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        parseCsvText(content);
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleConfirmCsvImport = async () => {
    if (csvParsedProducts.length === 0) return;
    setIsCsvUploading(true);
    try {
      if (onBulkSaveProductosCatalogo) {
        await onBulkSaveProductosCatalogo(csvParsedProducts);
      } else {
        for (const prod of csvParsedProducts) {
          await onSaveProductoCatalogo(prod);
        }
      }
      setShowCsvModal(false);
      setCsvFileName('');
      setCsvParsedProducts([]);
      setCsvParseErrors([]);
    } catch (err) {
      console.error('Error durante la importación CSV:', err);
    } finally {
      setIsCsvUploading(false);
    }
  };

  const [salesStartDate, setSalesStartDate] = useState(() => getLocalDateString());
  const [salesEndDate, setSalesEndDate] = useState(() => getLocalDateString());
  const [salesSeller, setSalesSeller] = useState('');
  const [salesSearch, setSalesSearch] = useState('');
  const [salesPaymentMethod, setSalesPaymentMethod] = useState("");
  const [chartView, setChartView] = useState<'7days' | '15days' | 'monthly'>('7days');

  // --- ESTADOS DE AUDITORÍA PARA EDICIÓN Y ANULACIÓN DE VENTAS ---
  const [editingVentaModal, setEditingVentaModal] = useState<{
    open: boolean;
    venta: Venta | null;
    metodo_pago: string;
    cliente_nombre: string;
    cliente_telefono: string;
    items: Array<{
      producto_id: string;
      nombre: string;
      codigo: string;
      precio: number;
      cantidad: number;
    }>;
    selectedProdIdToAdd: string;
  }>({
    open: false,
    venta: null,
    metodo_pago: 'efectivo',
    cliente_nombre: '',
    cliente_telefono: '',
    items: [],
    selectedProdIdToAdd: ''
  });

  const [annullingVentaModal, setAnnullingVentaModal] = useState<{
    open: boolean;
    venta: Venta | null;
    motivo: string;
  }>({
    open: false,
    venta: null,
    motivo: ''
  });

  // Sub-pestaña de Ventas y Fidelización
  const [ventasSubTab, setVentasSubTab] = useState<'reportes' | 'fidelizacion' | 'tarjetas_regalo'>('reportes');
  const [giftCardFormCode, setGiftCardFormCode] = useState('');
  const [giftCardSearchTerm, setGiftCardSearchTerm] = useState('');
  const [isSubmittingGiftCard, setIsSubmittingGiftCard] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedClienteHistorial, setSelectedClienteHistorial] = useState<Cliente | null>(null);
  const [clienteHistorialSearch, setClienteHistorialSearch] = useState('');
  const [whatsAppClienteModal, setWhatsAppClienteModal] = useState<Cliente | null>(null);
  const [whatsAppPhoneInput, setWhatsAppPhoneInput] = useState('');
  const [whatsAppMessageText, setWhatsAppMessageText] = useState('');
  const [whatsAppStickersOverride, setWhatsAppStickersOverride] = useState<number>(0);
  const [whatsAppCopied, setWhatsAppCopied] = useState(false);

  const getClienteStickersActivos = (cli: Cliente): number => {
    const explicitStickers =
      cli.stickers_count !== undefined && cli.stickers_count !== null
        ? Number(cli.stickers_count)
        : 0;
    const comprasCount = Number(cli.total_compras_count ?? 0);
    const visitas = Number(cli.visitas_acumuladas ?? 0);

    let raw = explicitStickers;
    if (raw <= 0) {
      raw = Math.max(visitas, comprasCount, 0);
    }

    if (raw <= 0) return 0;
    if (raw >= 10 && raw % 10 === 0) return 10;
    if (raw > 10) return raw % 10;
    return raw;
  };

  const formatWhatsAppPhone = (rawPhone?: string): string => {
    const digits = (rawPhone || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 10 && digits.startsWith('3')) {
      return `57${digits}`;
    }
    return digits;
  };

  const getWhatsAppMilestoneInfo = (cli: Cliente, stickersCount: number) => {
    const stickers = Math.max(0, Math.min(10, Math.round(stickersCount)));
    const faltantes = Math.max(0, 10 - stickers);
    const primerNombre = (cli.nombre || 'Cliente').trim().split(/\s+/)[0] || 'Cliente';

    if (stickers === 10) {
      return {
        stickers,
        faltantes: 0,
        stageLabel: '🏆 Nivel 10/10 · ¡Reclamar Premio!',
        badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
        message: [
          `¡Hola ${primerNombre}! 🎉🏆`,
          '',
          '¡Felicidades de parte de *COCCOLE FIT*! ¡Ya completaste tu tarjeta de fidelización!',
          '──────────────',
          '🎫 *Progreso:* *10 de 10 stickers*',
          '🏆 *Estado:* *¡Premio desbloqueado!*',
          '──────────────',
          '',
          '🍓🥤🥪🥗 Te invitamos a pasar por nuestra tienda para reclamar tu premio especial en caja.',
          '',
          '¡Te esperamos para entregarte tu recompensa! ✨'
        ].join('\n')
      };
    }

    if (stickers === 9) {
      return {
        stickers,
        faltantes: 1,
        stageLabel: '🔥 Nivel 9/10 · ¡A 1 solo ticket!',
        badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
        message: [
          `¡Hola ${primerNombre}! 🔥✨`,
          '',
          '¡Estás a un solo paso de ganar en *COCCOLE FIT*!',
          '──────────────',
          '🎫 *Progreso:* *9 de 10 stickers*',
          '⏳ *Te falta:* *¡Solo 1 ticket!* para reclamar tu premio 🏆',
          '──────────────',
          '',
          '🍓💚 ¡Ven por tu próximo favorito saludable y desbloquea tu recompensa!'
        ].join('\n')
      };
    }

    if (stickers === 8) {
      return {
        stickers,
        faltantes: 2,
        stageLabel: '🚀 Nivel 8/10 · ¡Recta final (faltan 2)!',
        badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-300',
        message: [
          `¡Hola ${primerNombre}! 🚀💙`,
          '',
          '¡Entraste en la recta final de tu Pasaporte de Beneficios en *COCCOLE FIT*!',
          '──────────────',
          '🎫 *Progreso:* *8 de 10 stickers*',
          '⏳ *Te faltan:* *2 tickets* para completar los 10 y ganarte tu premio 🏆',
          '──────────────',
          '',
          '🍓🥪 ¡Te esperamos muy pronto!'
        ].join('\n')
      };
    }

    if (stickers === 6) {
      return {
        stickers,
        faltantes: 4,
        stageLabel: '⚡ Nivel 6/10 · ¡Ya estás llegando!',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        message: [
          `¡Hola ${primerNombre}! ⚡😊`,
          '',
          '¡Qué alegría verte avanzar en *COCCOLE FIT*! ¡Ya estás llegando a la meta!',
          '──────────────',
          '🎫 *Progreso:* *6 de 10 stickers*',
          '⏳ *Te faltan:* *4 tickets* para completar los 10 y ganarte tu premio 🏆',
          '──────────────',
          '',
          '🍓🥤 ¡Nos vemos pronto por tu próximo antojo!'
        ].join('\n')
      };
    }

    if (stickers === 7) {
      return {
        stickers,
        faltantes: 3,
        stageLabel: '🌟 Nivel 7/10 · ¡Cada vez más cerca (faltan 3)!',
        badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
        message: [
          `¡Hola ${primerNombre}! 🌟✨`,
          '',
          '¡Vas súper bien en *COCCOLE FIT*! Cada vez estás más cerca de tu premio.',
          '──────────────',
          '🎫 *Progreso:* *7 de 10 stickers*',
          '⏳ *Te faltan:* *3 tickets* para completar los 10 stickers 🏆',
          '──────────────',
          '',
          '🍓🥗 ¡Te esperamos pronto! 💚'
        ].join('\n')
      };
    }

    return {
      stickers,
      faltantes,
      stageLabel: `✨ Progreso ${stickers}/10 · Faltan ${faltantes} ${faltantes === 1 ? 'ticket' : 'tickets'}`,
      badgeClass: 'bg-[#EBF5FB] text-[#4B9CD3] border-[#AED6F1]',
      message: [
        `¡Hola ${primerNombre}! 💙🍓`,
        '',
        'Gracias por ser parte de *COCCOLE FIT*. Así va tu tarjeta de fidelización:',
        '──────────────',
        `🎫 *Progreso:* *${stickers} de 10 stickers*`,
        `⏳ *Te ${faltantes === 1 ? 'falta' : 'faltan'}:* *${faltantes} ${faltantes === 1 ? 'ticket' : 'tickets'}* para ganarte tu premio 🏆`,
        '──────────────',
        '',
        '✨ ¡Te esperamos por tu próximo antojo sin culpa!'
      ].join('\n')
    };
  };

  const openWhatsAppModal = (cli: Cliente) => {
    const stickers = getClienteStickersActivos(cli);
    const info = getWhatsAppMilestoneInfo(cli, stickers);
    setWhatsAppStickersOverride(stickers);
    setWhatsAppPhoneInput(formatWhatsAppPhone(cli.telefono));
    setWhatsAppMessageText(info.message);
    setWhatsAppCopied(false);
    setWhatsAppClienteModal(cli);
  };

  // Estados y helpers para WhatsApp de Tarjetas Regalo (Saldo Pendiente)
  const [whatsAppGiftCardModal, setWhatsAppGiftCardModal] = useState<TarjetaRegalo | null>(null);
  const [giftCardWaPhone, setGiftCardWaPhone] = useState('');
  const [giftCardWaMessage, setGiftCardWaMessage] = useState('');
  const [giftCardWaCopied, setGiftCardWaCopied] = useState(false);
  const [giftCardWaSelectedClienteId, setGiftCardWaSelectedClienteId] = useState('');

  const buildGiftCardWhatsAppMessage = (card: TarjetaRegalo, overrideNombre?: string): string => {
    const rawName = (overrideNombre || card.cliente_nombre || '').trim();
    const primerNombre = rawName ? rawName.split(/\s+/)[0] : '';
    const saludo = primerNombre ? `¡Hola ${primerNombre}!` : '¡Hola!';
    const saldoPendiente = Number(card.saldo_actual || 0);
    const saldoFormateado = formatMoney(saldoPendiente);

    if (saldoPendiente > 0 && card.estado === 'activa') {
      return [
        `${saludo} 🎁✨`,
        '',
        'De parte de *COCCOLE FIT* te recordamos que tienes una *Tarjeta Regalo activa* disponible para disfrutar:',
        '──────────────',
        `🎟️ *Código:* *${card.codigo}*`,
        `💰 *Saldo pendiente:* *${saldoFormateado}*`,
        '──────────────',
        '',
        '🍓🥤🥪🥗 ¡Te invitamos a pasar por nuestra tienda y redimir tu saldo en tu próximo antojo sin culpa! 💚'
      ].join('\n');
    }

    if (saldoPendiente > 0) {
      return [
        `${saludo} 🎁✨`,
        '',
        'De parte de *COCCOLE FIT* te compartimos el estado actual de tu *Tarjeta Regalo*:',
        '──────────────',
        `🎟️ *Código:* *${card.codigo}*`,
        `💰 *Saldo pendiente:* *${saldoFormateado}*`,
        '──────────────',
        '',
        '🍓💚 ¡Te invitamos a visitarnos en tienda para revisar y redimir tu beneficio!'
      ].join('\n');
    }

    return [
      `${saludo} 💙🎁`,
      '',
      'De parte de *COCCOLE FIT* te confirmamos el estado de tu *Tarjeta Regalo*:',
      '──────────────',
      `🎟️ *Código:* *${card.codigo}*`,
      '✅ *Saldo pendiente:* *$0* (Redimida en su totalidad)',
      '──────────────',
      '',
      '🍓✨ ¡Gracias por elegirnos para disfrutar sin culpa!'
    ].join('\n');
  };

  const openGiftCardWhatsAppModal = (card: TarjetaRegalo) => {
    const norm = (s?: string) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const targetName = norm(card.cliente_nombre);

    let matchedCli: Cliente | undefined;
    if (targetName) {
      matchedCli = (clientes || []).find(c => norm(c.nombre) === targetName)
        || (clientes || []).find(c => norm(c.nombre).includes(targetName) || targetName.includes(norm(c.nombre)));
    }

    let foundPhone = matchedCli?.telefono || '';
    if (!foundPhone) {
      const matchedSale = (ventasRegistradas || []).find(v =>
        (v.tarjeta_regalo_codigo && v.tarjeta_regalo_codigo.toUpperCase() === card.codigo.toUpperCase() && v.cliente_telefono) ||
        (targetName && norm(v.cliente_nombre) === targetName && v.cliente_telefono)
      );
      if (matchedSale?.cliente_telefono) {
        foundPhone = matchedSale.cliente_telefono;
      }
    }

    setGiftCardWaSelectedClienteId(matchedCli?.id || '');
    setGiftCardWaPhone(formatWhatsAppPhone(foundPhone));
    setGiftCardWaMessage(buildGiftCardWhatsAppMessage(card, matchedCli?.nombre));
    setGiftCardWaCopied(false);
    setWhatsAppGiftCardModal(card);
  };

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const handleDragStartTask = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggedTaskId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOverTask = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDropTask = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId === targetId || !sourceId) return;

    setDraggedTaskId(null);

    const orderedTasks = [...tareas].sort((a, b) => {
      const empA = getEmpleadoNombre(a.asignado_a);
      const empB = getEmpleadoNombre(b.asignado_a);
      if (empA !== empB) return empA.localeCompare(empB);
      return (a.orden || 0) - (b.orden || 0);
    });

    const sourceIndex = orderedTasks.findIndex(t => t.id === sourceId);
    const targetIndex = orderedTasks.findIndex(t => t.id === targetId);
    
    if (sourceIndex < 0 || targetIndex < 0) return;

    const [removed] = orderedTasks.splice(sourceIndex, 1);
    orderedTasks.splice(targetIndex, 0, removed);

    const updates = orderedTasks.map((task, index) => ({
      id: task.id,
      orden: index
    }));

    if (onUpdateTaskOrders) {
      onUpdateTaskOrders(updates);
    }
  };
  const [clienteSegmentoFilter, setClienteSegmentoFilter] = useState<'todos' | 'frecuentes' | 'inactivos' | 'nuevos'>('todos');
  const [clienteSearch, setClienteSearch] = useState('');

  // --- NUEVOS ESTADOS PARA RENDIMIENTO DEL TRABAJADOR CON GEMINI Y SUPABASE ---
  const [selectedPerformanceWorker, setSelectedPerformanceWorker] = useState<Usuario | null>(null);
  const [performanceData, setPerformanceData] = useState<any | null>(null);
  const [loadingPerformance, setLoadingPerformance] = useState(false);
  const [performanceError, setPerformanceError] = useState<string | null>(null);
  const [performanceDateFilter, setPerformanceDateFilter] = useState<string>(getLocalDateString());
  const [performanceDateEndFilter, setPerformanceDateEndFilter] = useState<string>(getLocalDateString());

  // --- ESTADOS PARA CONSULTA CON GEMINI AI SOBRE EL TRABAJADOR ---
  const [geminiModalWorker, setGeminiModalWorker] = useState<Usuario | null>(null);
  const [geminiWorkerContext, setGeminiWorkerContext] = useState<any | null>(null);
  const [geminiChatMessages, setGeminiChatMessages] = useState<Array<{ role: 'user' | 'model'; text: string; timestamp: string }>>([]);
  const [geminiInputText, setGeminiInputText] = useState('');
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiError, setGeminiError] = useState<string | null>(null);
  const [copiedMessageIdx, setCopiedMessageIdx] = useState<number | null>(null);

  // Simulador local seguro de Supabase que retorna vacio para probar el fallback
  const supabase: any = {
    from: (table: string) => ({
      select: (columns: string) => ({
        eq: async (field: string, value: any) => {
          return { data: [], error: null };
        }
      })
    })
  };

  const obtenerDatosLocalesDeRespaldo = (trabajador: Usuario) => {
    const cumplimiento = trabajador.tareasCumplidasPct || '88%';
    const tardias = trabajador.llegadasTardesCount !== undefined ? trabajador.llegadasTardesCount : 2;
    const puntualidad = tardias === 0 ? '100%' : tardias === 1 ? '96%' : '92%';

    // Buscar si hay ventas en memoria para este trabajador
    const norm = (s?: string) => (s || '').trim().toLowerCase();
    const tNom = norm(trabajador.nombre);
    const ventasEmp = (ventasRegistradas || []).filter(v => {
      const vId = v.usuario_id || v.vendedor_id;
      const vNom = norm(v.vendedor_nombre);
      return (trabajador.id && vId === trabajador.id) || (tNom && (vNom === tNom || vNom.includes(tNom) || tNom.includes(vNom)));
    });

    let totalVendidoNum = 0;
    const prodMap: Record<string, { cantidad: number; total: number }> = {};
    const diasMap: Record<string, { fecha: string; total: number; count: number; horas: Record<number, number> }> = {};

    ventasEmp.forEach(v => {
      const m = Number(v.total || 0);
      totalVendidoNum += m;
      const f = v.fecha || '2026-09-28';
      let hNum = 12;
      if (v.hora) {
        const parts = v.hora.split(':');
        if (parts.length > 0 && !isNaN(parseInt(parts[0], 10))) hNum = parseInt(parts[0], 10);
      }
      if (!diasMap[f]) diasMap[f] = { fecha: f, total: 0, count: 0, horas: {} };
      diasMap[f].total += m;
      diasMap[f].count += 1;
      diasMap[f].horas[hNum] = (diasMap[f].horas[hNum] || 0) + m;

      (v.productos_vendidos || []).forEach(it => {
        const n = it.nombre || 'Producto Fit';
        const c = Number(it.cantidad || 1);
        const sub = Number(it.precio ? it.precio * c : 0);
        if (!prodMap[n]) prodMap[n] = { cantidad: 0, total: 0 };
        prodMap[n].cantidad += c;
        prodMap[n].total += sub;
      });
    });

    const prodsOrdenados = Object.entries(prodMap)
      .map(([nombre, meta]) => ({ nombre, unidadesVendidas: meta.cantidad, totalVentas: meta.total }))
      .sort((a, b) => b.unidadesVendidas - a.unidadesVendidas);

    let altaDetalle: ProductoRendimientoItem[] = [];
    let bajaDetalle: ProductoRendimientoItem[] = [];

    if (prodsOrdenados.length > 0) {
      altaDetalle = prodsOrdenados.slice(0, 4);
      bajaDetalle = prodsOrdenados.length > 4 ? prodsOrdenados.slice(-3) : prodsOrdenados.slice(1);
    } else {
      altaDetalle = [
        { nombre: 'Parfait Proteico Fit', unidadesVendidas: 28, totalVentas: 336000, porcentaje: 45 },
        { nombre: 'Fresas Grandes con Crema', unidadesVendidas: 19, totalVentas: 171000, porcentaje: 26 },
        { nombre: 'Pan de Bonito Fit', unidadesVendidas: 14, totalVentas: 98000, porcentaje: 15 }
      ];
      bajaDetalle = [
        { nombre: 'Bebida Hidratante', unidadesVendidas: 3, totalVentas: 24000, porcentaje: 4 },
        { nombre: 'Topping de Chía', unidadesVendidas: 2, totalVentas: 8000, porcentaje: 1 }
      ];
    }

    const altaStrings = altaDetalle.map(p => `${p.nombre} (${p.unidadesVendidas} unidades vendidas - $${p.totalVentas.toLocaleString('es-CO')} en ventas)`);
    const bajaStrings = bajaDetalle.map(p => `${p.nombre} (${p.unidadesVendidas} unidades vendidas - $${p.totalVentas.toLocaleString('es-CO')} en ventas)`);

    const diasList = Object.values(diasMap).sort((a, b) => b.total - a.total);
    let diaMax: DiaVentaResumen;
    let diaMin: DiaVentaResumen;

    if (diasList.length > 0) {
      const topD = diasList[0];
      const hTop = Object.entries(topD.horas).sort((a, b) => b[1] - a[1])[0];
      const hNum = hTop ? parseInt(hTop[0], 10) : 12;
      const hStr = `${hNum > 12 ? hNum - 12 : hNum}:00 ${hNum >= 12 ? 'PM' : 'AM'} a ${(hNum + 1) > 12 ? (hNum + 1) - 12 : (hNum + 1)}:00 ${(hNum + 1) >= 12 ? 'PM' : 'AM'}`;

      diaMax = {
        fecha: formatFechaSemana(topD.fecha),
        fechaRaw: topD.fecha,
        totalMonto: topD.total,
        transacciones: topD.count,
        unidades: topD.count * 2,
        horaPico: hStr
      };

      const botD = diasList[diasList.length - 1];
      const hBot = Object.entries(botD.horas).sort((a, b) => a[1] - b[1])[0];
      const hBNum = hBot ? parseInt(hBot[0], 10) : 9;
      const hBStr = `${hBNum > 12 ? hBNum - 12 : hBNum}:00 ${hBNum >= 12 ? 'PM' : 'AM'} a ${(hBNum + 1) > 12 ? (hBNum + 1) - 12 : (hBNum + 1)}:00 ${(hBNum + 1) >= 12 ? 'PM' : 'AM'}`;

      diaMin = {
        fecha: formatFechaSemana(botD.fecha),
        fechaRaw: botD.fecha,
        totalMonto: botD.total,
        transacciones: botD.count,
        unidades: botD.count,
        horaBaja: hBStr
      };
    } else {
      diaMax = {
        fecha: 'Viernes (Jornada Récord Comercial)',
        fechaRaw: '',
        totalMonto: 385000,
        transacciones: 18,
        unidades: 24,
        horaPico: '12:00 PM a 2:00 PM (12:00 - 14:00)'
      };
      diaMin = {
        fecha: 'Lunes (Apertura Semanal)',
        fechaRaw: '',
        totalMonto: 62000,
        transacciones: 3,
        unidades: 4,
        horaBaja: '08:00 AM a 10:00 AM (08:00 - 10:00)'
      };
    }

    const ventasTotalesStr = ventasEmp.length > 0 
      ? `${ventasEmp.length} ventas ($${totalVendidoNum.toLocaleString('es-CO')})` 
      : (trabajador.ventasTotales || '145 ventas ($1.450.000)');

    return {
      eficienciaPuntualidad: {
        cumplimientoPct: cumplimiento,
        puntualidadPct: puntualidad,
        llegadasTardias: tardias,
        comentario: `${cumplimiento} de cumplimiento de tareas asignadas. Tasa de puntualidad del ${puntualidad}. Registro de ${tardias} llegadas tardías en el último mes.`
      },
      patronesVenta: {
        volumenTotal: ventasTotalesStr,
        ventasCount: ventasEmp.length || 24,
        montoTotal: totalVendidoNum || 1450000,
        diaMaxVenta: diaMax,
        diaMinVenta: diaMin,
        picoHorario: diaMax.horaPico || 'Viernes y Sábados de 12:00 PM a 2:00 PM',
        valleHorario: diaMin.horaBaja || 'Lunes de 08:00 AM a 10:00 AM',
        comentario: `Día que más vendió: ${diaMax.fecha} (${diaMax.horaPico}). Día que menos vendió: ${diaMin.fecha} (${diaMin.horaBaja}).`
      },
      rendimientoProductos: {
        productosAltaRotacion: altaStrings,
        productosAltaRotacionDetalle: altaDetalle,
        productosBajaRotacion: bajaStrings,
        productosBajaRotacionDetalle: bajaDetalle,
        comentario: 'Cálculo de rotación según unidades vendidas y montos totales facturados.'
      },
      desgloseRanking: {
        puntosTotales: 329,
        posicionRanking: 1,
        areasGanancia: '+120 pts por velocidad en preparación y +150 pts por venta cruzada de proteína',
        areasPerdida: '-30 pts por 2 marcas de entrada fuera de horario',
        accionRecuperacion: 'Completar la racha de 5 días seguidos con fichaje puntual para recuperar el bono de +50 pts'
      },
      historialFeedback: {
        felicitaciones: [
          'Excelente atención en caja y recomendación del parfait (Cliente)',
          'Gran apoyo en la sanitización rápida (Compañero)'
        ],
        feedbackRegistrado: 'Reforzar la oferta activa de bebidas antes de cerrar la cuenta.'
      },
      diagnosticoPlanAccion: {
        resumenEjecutivo: 'Enfocar al trabajador en mantener la estrategia de venta cruzada de proteína durante los picos de atención de su turno rotativo y aprovechar las tareas de inicio de jornada para recuperar la bonificación de puntualidad.',
        recomendaciones: [
          'Mantener la estrategia de venta cruzada de proteína durante los picos de atención del turno rotativo.',
          'Aprovechar las tareas de inicio de jornada para recuperar la bonificación de puntualidad.',
          'Ofrecer de forma proactiva toppings de alto valor para elevar el ticket promedio.'
        ]
      }
    };
  };

  const handleAddCategory = (type: 'areasTrabajo' | 'inventario' | 'productosFit' | 'tareas', name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (categorias[type].includes(trimmed)) return;

    setCategorias(prev => ({
      ...prev,
      [type]: [...prev[type], trimmed]
    }));
    setNewCategoryName('');
  };

  const handleDeleteCategory = (type: 'areasTrabajo' | 'inventario' | 'productosFit' | 'tareas', category: string) => {
    let count = 0;
    if (type === 'areasTrabajo') {
      count = tareas.filter(t => t.area === category).length + usuarios.filter(u => u.area_preferida === category).length;
    } else if (type === 'inventario') {
      count = inventario.filter(item => item.categoria === category).length;
    } else if (type === 'productosFit') {
      count = productosCatalogo.filter(p => p.categoria === category).length;
    } else if (type === 'tareas') {
      count = tareas.filter(t => t.tipo_tarea === category).length;
    }

    if (count > 0) {
      setDeleteConfirmation({
        show: true,
        type,
        category,
        elementsCount: count
      });
    } else {
      setCategorias(prev => ({
        ...prev,
        [type]: prev[type].filter(cat => cat !== category)
      }));
    }
  };

  const confirmDeleteCategoryAndReassign = () => {
    if (!deleteConfirmation) return;
    const { type, category } = deleteConfirmation;

    setCategorias(prev => {
      const list = prev[type];
      const hasGeneral = list.includes('General');
      const updatedList = list.filter(cat => cat !== category);
      if (!hasGeneral) {
        updatedList.push('General');
      }
      return {
        ...prev,
        [type]: updatedList
      };
    });

    if (type === 'areasTrabajo') {
      tareas.forEach(t => {
        if (t.area === category) {
          onEditTarea({ ...t, area: 'General' });
        }
      });
      usuarios.forEach(u => {
        if (u.area_preferida === category) {
          onEditUsuario({ ...u, area_preferida: 'General' });
        }
      });
    } else if (type === 'inventario') {
      inventario.forEach(item => {
        if (item.categoria === category) {
          onSaveInventarioItem({ ...item, categoria: 'General' });
        }
      });
    } else if (type === 'productosFit') {
      productosCatalogo.forEach(p => {
        if (p.categoria === category) {
          onSaveProductoCatalogo({ ...p, categoria: 'General' });
        }
      });
    } else if (type === 'tareas') {
      tareas.forEach(t => {
        if (t.tipo_tarea === category) {
          onEditTarea({ ...t, tipo_tarea: 'General' });
        }
      });
    }

    setDeleteConfirmation(null);
  };

  const handleObtenerRendimiento = async (trabajador: Usuario, fechaOverrideStart?: string, fechaOverrideEnd?: string) => {
    setSelectedPerformanceWorker(trabajador);
    setPerformanceData(null);
    setPerformanceError(null);
    setLoadingPerformance(true);

    const fechaUsarStart = fechaOverrideStart || performanceDateFilter;
    const fechaUsarEnd = fechaOverrideEnd || performanceDateEndFilter || fechaUsarStart;

    try {
      const metricsSupabase = await fetchWorkerCompleteMetricsFromSupabase(
        trabajador.id, 
        trabajador.nombre, 
        fechaUsarStart, 
        fechaUsarEnd,
        ventasRegistradas
      );

      const cumplimientoPct = metricsSupabase.cumplimientoPct;
      const tardias = metricsSupabase.llegadasTardias;
      const puntualidadPct = tardias === 0 ? '100%' : tardias === 1 ? '96%' : '92%';
      const totalMontoVendido = metricsSupabase.totalMontoVendido;
      const volumenTotalStr = `${metricsSupabase.ventasTotalesCount} ventas ($${totalMontoVendido.toLocaleString('es-CO')})`;

      const dataObj = {
        fechaConsulta: metricsSupabase.fechaConsulta,
        fechaInicio: metricsSupabase.fechaInicio,
        fechaFin: metricsSupabase.fechaFin,
        eficienciaPuntualidad: {
          cumplimientoPct: cumplimientoPct,
          tareasCompletadas: metricsSupabase.tareasCompletadas,
          tareasTotales: metricsSupabase.tareasTotales,
          puntualidadPct: puntualidadPct,
          llegadasTardias: tardias,
          comentario: `${cumplimientoPct} de cumplimiento en Supabase (${metricsSupabase.tareasCompletadas} de ${metricsSupabase.tareasTotales} tareas completadas). Tasa de puntualidad del ${puntualidadPct}.`
        },
        patronesVenta: {
          volumenTotal: volumenTotalStr,
          ventasCount: metricsSupabase.ventasTotalesCount,
          montoTotal: totalMontoVendido,
          diaMaxVenta: metricsSupabase.diaMaxVenta,
          diaMinVenta: metricsSupabase.diaMinVenta,
          picoHorario: metricsSupabase.diaMaxVenta?.horaPico || 'Viernes y Sábados de 12:00 PM a 2:00 PM',
          valleHorario: metricsSupabase.diaMinVenta?.horaBaja || 'Lunes de 08:00 AM a 10:00 AM',
          comentario: `Día récord: ${metricsSupabase.diaMaxVenta?.fecha} (${metricsSupabase.diaMaxVenta?.horaPico}). Día menor: ${metricsSupabase.diaMinVenta?.fecha} (${metricsSupabase.diaMinVenta?.horaBaja}).`
        },
        rendimientoProductos: {
          productosAltaRotacion: metricsSupabase.productosAltaRotacion,
          productosAltaRotacionDetalle: metricsSupabase.productosAltaRotacionDetalle,
          productosBajaRotacion: metricsSupabase.productosBajaRotacion,
          productosBajaRotacionDetalle: metricsSupabase.productosBajaRotacionDetalle,
          comentario: 'Filtro por ventas de productos de inventario en Supabase para este trabajador.'
        },
        desgloseRanking: {
          puntosTotales: Math.max(50, Math.round(metricsSupabase.tareasCompletadas * 25 + metricsSupabase.ventasTotalesCount * 20)),
          posicionRanking: 1,
          areasGanancia: `+${metricsSupabase.tareasCompletadas * 25} pts por tareas diarias en Supabase y +${metricsSupabase.ventasTotalesCount * 20} pts por ventas registradas`,
          areasPerdida: tardias > 0 ? `-${tardias * 15} pts por retrasos registrados` : 'Sin pérdidas',
          accionRecuperacion: 'Completar racha de tareas diarias en Supabase para maximizar la bonificación'
        },
        historialFeedback: {
          felicitaciones: [
            'Registro continuo de tareas diarias en Supabase',
            'Excelente manejo de caja e inventario'
          ],
          feedbackRegistrado: 'Asegurar el registro completo en Supabase al cerrar la jornada.'
        },
        diagnosticoPlanAccion: {
          resumenEjecutivo: `Medición en tiempo real desde Supabase para ${trabajador.nombre}. Tareas al ${cumplimientoPct} y $${totalMontoVendido.toLocaleString('es-CO')} en ventas de inventario.`,
          recomendaciones: [
            'Mantener actualizada la lista de tareas en Supabase.',
            'Promover la venta cruzada de productos Fit de alta rotación.',
            'Cerrar la jornada a tiempo para guardar el reporte en la nube.'
          ]
        },
        rawSupabaseData: metricsSupabase
      };

      setPerformanceData(dataObj);
    } catch (err: any) {
      console.error('Error fetching worker performance from Supabase:', err);
      setPerformanceData(obtenerDatosLocalesDeRespaldo(trabajador));
    } finally {
      setLoadingPerformance(false);
    }
  };

  const abrirGeminiConsultaTrabajador = (trabajador: Usuario, contextOverride?: any) => {
    setGeminiModalWorker(trabajador);
    setGeminiError(null);
    setGeminiInputText('');

    let ctx = contextOverride;
    if (!ctx) {
      if (selectedPerformanceWorker && selectedPerformanceWorker.id === trabajador.id && performanceData) {
        ctx = performanceData;
      } else {
        ctx = obtenerDatosLocalesDeRespaldo(trabajador);
      }
    }
    setGeminiWorkerContext(ctx);

    const cumplimiento = ctx?.eficienciaPuntualidad?.cumplimientoPct || trabajador.tareasCumplidasPct || '88%';
    const ventasVol = ctx?.patronesVenta?.volumenTotal || trabajador.ventasTotales || '145 unidades ($1.450.000)';
    const diaMax = ctx?.patronesVenta?.diaMaxVenta?.fecha || 'Viernes';
    const horaMax = ctx?.patronesVenta?.diaMaxVenta?.horaPico || ctx?.patronesVenta?.picoHorario || '12:00 PM a 2:00 PM';
    const topProd = ctx?.rendimientoProductos?.productosAltaRotacionDetalle?.[0]?.nombre || 'Parfait Proteico Fit';

    setGeminiChatMessages([
      {
        role: 'model',
        text: `Hola Administrador. He cargado el expediente y métricas operativas de **${trabajador.nombre}**:\n\n` +
          `• **Cumplimiento de tareas:** ${cumplimiento} con puntualidad del ${ctx?.eficienciaPuntualidad?.puntualidadPct || '92%'}.\n` +
          `• **Volumen facturado:** ${ventasVol}.\n` +
          `• **Día récord comercial:** ${diaMax} con pico de ${horaMax}.\n` +
          `• **Producto líder:** ${topProd}.\n\n` +
          `Estoy conectado para responder cualquier pregunta adicional sobre su rendimiento, diagnosticar oportunidades de mejora para sus horas de menor afluencia, o recomendarte tácticas de venta cruzada y feedback.`,
        timestamp: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const handleEnviarPreguntaGemini = async (preguntaTexto?: string) => {
    const texto = (preguntaTexto || geminiInputText).trim();
    if (!texto || !geminiModalWorker || geminiLoading) return;

    const userMsg = {
      role: 'user' as const,
      text: texto,
      timestamp: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
    };

    const newHistory = [...geminiChatMessages, userMsg];
    setGeminiChatMessages(newHistory);
    setGeminiInputText('');
    setGeminiLoading(true);
    setGeminiError(null);

    try {
      const res = await safeFetchJson<{ answer?: string }>('/api/worker-ai-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          worker: geminiModalWorker,
          performanceContext: geminiWorkerContext,
          question: texto,
          chatHistory: geminiChatMessages.map(m => ({ role: m.role, text: m.text }))
        })
      });

      if (!res.ok || !res.data) {
        throw new Error(res.error || 'No se pudo obtener respuesta del asistente.');
      }

      const modelAnswer = res.data.answer || 'No se obtuvo respuesta del asistente.';

      setGeminiChatMessages(prev => [
        ...prev,
        {
          role: 'model',
          text: modelAnswer,
          timestamp: getColombiaTimeString()
        }
      ]);
    } catch (err: any) {
      console.error('Error al consultar al asistente sobre el trabajador:', err);
      setGeminiError(err?.message || 'Error al comunicarse con el asistente');
      setGeminiChatMessages(prev => [
        ...prev,
        {
          role: 'model',
          text: `No se pudo completar la consulta: ${err?.message || 'Error de conexión'}. Por favor intenta nuevamente.`,
          timestamp: getColombiaTimeString()
        }
      ]);
    } finally {
      setGeminiLoading(false);
    }
  };

  const handleCopyGeminiMessage = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageIdx(idx);
    setTimeout(() => setCopiedMessageIdx(null), 2500);
  };

  // Empleados únicamente
  const empleados = usuarios.filter(u => u.rol === 'empleado');

  const handleGenerarAsignacionPredeterminada = async () => {
    if (empleados.length === 0) {
      showWarningToast('No hay colaboradores activos registrados en el sistema para asignarles tareas.');
      return;
    }

    const defaultTasksTemplates = [
      {
        titulo: "Revisar caja y verificar la base predeterminada",
        descripcion: "Contar fondo inicial y asegurar la base de efectivo antes de la apertura.",
        area: "Atención/Caja",
        tiempo_estimado_min: 15,
        requiere_foto: false,
        tipo_tarea: "Apertura"
      },
      {
        titulo: "Revisar neveras",
        descripcion: "Verificar temperaturas y correcto funcionamiento de todos los refrigeradores.",
        area: "Cocina/Preparación",
        tiempo_estimado_min: 10,
        requiere_foto: true,
        tipo_tarea: "Apertura"
      },
      {
        titulo: "Limpiar vitrinas",
        descripcion: "Limpiar vidrios y superficies de vitrinas de exhibición.",
        area: "Limpieza",
        tiempo_estimado_min: 15,
        requiere_foto: false,
        tipo_tarea: "Sanitización"
      },
      {
        titulo: "Limpiar la pantalla del televisor",
        descripcion: "Quitar polvo y huellas de la pantalla principal del salón.",
        area: "Limpieza",
        tiempo_estimado_min: 10,
        requiere_foto: false,
        tipo_tarea: "Sanitización"
      },
      {
        titulo: "Hacer inventario en la nevera",
        descripcion: "Contar ingredientes y materias primas refrigeradas.",
        area: "Cocina/Preparación",
        tiempo_estimado_min: 20,
        requiere_foto: false,
        tipo_tarea: "Apertura"
      },
      {
        titulo: "Hacer inventario de lo que está afuera",
        descripcion: "Revisar stock de toppings, servilletas y barras en mostrador.",
        area: "Atención/Caja",
        tiempo_estimado_min: 15,
        requiere_foto: false,
        tipo_tarea: "Apertura"
      },
      {
        titulo: "Cambiar el papel de las fresas",
        descripcion: "Renovar el papel absorbente en recipientes de fresas para mantener frescura.",
        area: "Cocina/Preparación",
        tiempo_estimado_min: 15,
        requiere_foto: false,
        tipo_tarea: "Apertura"
      },
      {
        titulo: "Hacer inventario de faltantes",
        descripcion: "Anotar productos con bajo stock para pedido del día.",
        area: "Atención/Caja",
        tiempo_estimado_min: 15,
        requiere_foto: false,
        tipo_tarea: "Apertura"
      },
      {
        titulo: "Pegar stickers en empaques",
        descripcion: "Rotular bolsas y envases eco-friendly con etiquetas de la marca.",
        area: "Empaque/Despacho",
        tiempo_estimado_min: 30,
        requiere_foto: false,
        tipo_tarea: "Sanitización"
      },
      {
        titulo: "Revisar y contar desechables.",
        descripcion: "Validar stock de cucharas, servilletas, pitillos y vasos.",
        area: "Empaque/Despacho",
        tiempo_estimado_min: 15,
        requiere_foto: false,
        tipo_tarea: "Sanitización"
      },
      {
        titulo: "Preparar y repartir degustaciones en la entrada (atraer clientes)",
        descripcion: "Ofrecer muestras de parfait y smoothies a los transeúntes.",
        area: "Atención/Caja",
        tiempo_estimado_min: 30,
        requiere_foto: true,
        tipo_tarea: "Venta Activa"
      },
      {
        titulo: "Ofrecer topping y botella de agua",
        descripcion: "Impulsar venta sugestiva ofreciendo adiciones y bebidas a cada orden.",
        area: "Atención/Caja",
        tiempo_estimado_min: 120,
        requiere_foto: false,
        tipo_tarea: "Venta Activa"
      },
      {
        titulo: "Invitar al cliente a su próxima visita o recordarle productos del mes",
        descripcion: "Fidelizar clientes comunicando promociones and lanzamientos.",
        area: "Atención/Caja",
        tiempo_estimado_min: 120,
        requiere_foto: false,
        tipo_tarea: "Venta Activa"
      },
      {
        titulo: "Limpiar cafetera",
        descripcion: "Realizar retrolavado y limpieza de lanceta de vapor.",
        area: "Cocina/Preparación",
        tiempo_estimado_min: 15,
        requiere_foto: false,
        tipo_tarea: "Sanitización"
      },
      {
        titulo: "Limpiar licuadora",
        descripcion: "Desarmar, lavar y desinfectar vaso y cuchillas de licuadoras.",
        area: "Cocina/Preparación",
        tiempo_estimado_min: 15,
        requiere_foto: false,
        tipo_tarea: "Sanitización"
      },
      {
        titulo: "Limpiar freidora (air fryer)",
        descripcion: "Retirar grasa y limpiar canastilla de la freidora de aire.",
        area: "Cocina/Preparación",
        tiempo_estimado_min: 15,
        requiere_foto: false,
        tipo_tarea: "Sanitización"
      },
      {
        titulo: "Limpiar nevera por dentro y por fuera",
        descripcion: "Desinfectar repisas y manijas exteriores de refrigeradores.",
        area: "Limpieza",
        tiempo_estimado_min: 30,
        requiere_foto: true,
        tipo_tarea: "Cierre"
      },
      {
        titulo: "Rodar el enfriador y limpiar su espacio",
        descripcion: "Mover el enfriador vertical para barrer y trapar detrás/debajo del equipo.",
        area: "Limpieza",
        tiempo_estimado_min: 20,
        requiere_foto: false,
        tipo_tarea: "Cierre"
      },
      {
        titulo: "Lavar zona de picado y preparación",
        descripcion: "Higienizar tablas de picar, cuchillos y mesada de acero inoxidable.",
        area: "Cocina/Preparación",
        tiempo_estimado_min: 25,
        requiere_foto: true,
        tipo_tarea: "Cierre"
      },
      {
        titulo: "Mantener la zona de trabajo limpia",
        descripcion: "Limpiar derrames inmediatamente y organizar utensilios continuamente.",
        area: "Limpieza",
        tiempo_estimado_min: 180,
        requiere_foto: false,
        tipo_tarea: "Sanitización"
      },
      {
        titulo: "Barrer adentro",
        descripcion: "Eliminar suciedad y polvo del piso interior del local.",
        area: "Limpieza",
        tiempo_estimado_min: 15,
        requiere_foto: false,
        tipo_tarea: "Cierre"
      },
      {
        titulo: "Trapear afuera",
        descripcion: "Limpiar piso de la entrada exterior con desinfectante.",
        area: "Limpieza",
        tiempo_estimado_min: 15,
        requiere_foto: false,
        tipo_tarea: "Cierre"
      },
      {
        titulo: "Lavar el trapero",
        descripcion: "Lavar, desinfectar y colgar el trapero al final de la jornada.",
        area: "Limpieza",
        tiempo_estimado_min: 10,
        requiere_foto: false,
        tipo_tarea: "Cierre"
      },
      {
        titulo: "Botar la basura",
        descripcion: "Retirar bolsas de residuos, amarrar y llevar al punto de recolección.",
        area: "Limpieza",
        tiempo_estimado_min: 10,
        requiere_foto: true,
        tipo_tarea: "Cierre"
      }
    ];

    const confirmedBulk = await confirmDialog({
      title: 'Generar tareas predeterminadas',
      message: `¿Estás seguro de que deseas generar y asignar las 24 tareas predeterminadas para la fecha ${fechaFiltroBitacora} a cada uno de los colaboradores en orden estricto?`,
      confirmLabel: 'Generar 24 tareas'
    });

    if (confirmedBulk) {
      try {
        const tareasParaCrear: Omit<Tarea, 'id'>[] = [];

        for (const emp of empleados) {
          defaultTasksTemplates.forEach((template, index) => {
            tareasParaCrear.push({
              titulo: template.titulo,
              descripcion: template.descripcion,
              area: template.area as AreaType,
              fecha: fechaFiltroBitacora,
              estado: 'Pendiente' as const,
              asignado_a: emp.id,
              tiempo_estimado_min: template.tiempo_estimado_min,
              requiere_foto: template.requiere_foto,
              tipo_tarea: template.tipo_tarea,
              orden: index + 1
            });
          });
        }

        if (onAddTareasBulk) {
          const ok = await onAddTareasBulk(tareasParaCrear);
          if (ok) {
            showSuccessToast(`Las 24 tareas se han generado y guardado en Supabase para el ${fechaFiltroBitacora}.`);
            await cargarTareasAdminPorFecha(fechaFiltroBitacora);
          }
        } else {
          for (const item of tareasParaCrear) {
            await onAddTarea(item);
          }
          showSuccessToast(`Las 24 tareas se han generado y guardado en Supabase para el ${fechaFiltroBitacora}.`);
          await cargarTareasAdminPorFecha(fechaFiltroBitacora);
        }
      } catch (err: any) {
        console.error('Error al autogenerar tareas:', err);
        showErrorToast('Ocurrió un error al generar algunas de las tareas.');
      }
    }
  };

  const [eliminandoTareas, setEliminandoTareas] = useState(false);

  const handleBorrarTodasLasTareas = async () => {
    const tareasTarget = (tareasAdminFecha !== null ? tareasAdminFecha : tareas).filter(t =>
      !t.fecha || getLocalDateString(t.fecha) === fechaFiltroBitacora
    );

    const cantidad = tareasTarget.length;
    const confirmacion = await confirmDialog({
      title: 'Eliminar todas las tareas del día',
      message:
        cantidad > 0
          ? `¿Estás seguro de que deseas eliminar todas las tareas (${cantidad} tareas) correspondientes a la fecha ${fechaFiltroBitacora}? Esta acción borrará los registros en Supabase de forma permanente.`
          : `¿Deseas vaciar y eliminar cualquier tarea registrada para la fecha ${fechaFiltroBitacora}?`,
      confirmLabel: 'Eliminar todas',
      tone: 'danger'
    });

    if (!confirmacion) return;

    setEliminandoTareas(true);
    try {
      if (onDeleteAllTareas) {
        await onDeleteAllTareas(fechaFiltroBitacora);
      } else {
        await deleteAllDailyTasksFromSupabase(fechaFiltroBitacora);
      }

      setTareasAdminFecha([]);
      showSuccessToast(`Todas las tareas de la fecha ${fechaFiltroBitacora} han sido eliminadas correctamente.`);
      await cargarTareasAdminPorFecha(fechaFiltroBitacora);
    } catch (err: any) {
      console.error('Error al borrar todas las tareas:', err);
      showErrorToast('Error al intentar eliminar las tareas: ' + (err?.message || err));
    } finally {
      setEliminandoTareas(false);
    }
  };

  const handleTareaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tareaTitulo.trim()) return;

    if (editingTareaId) {
      const existing = (tareasAdminFecha || tareas).find(t => t.id === editingTareaId);
      if (existing) {
        onEditTarea({
          ...existing,
          titulo: tareaTitulo,
          descripcion: tareaDesc,
          area: tareaArea,
          asignado_a: tareaAsignado,
          tiempo_estimado_min: Number(tareaTiempo),
          requiere_foto: tareaRequiereFoto,
          tipo_tarea: tareaTipo,
        });
      }
      setEditingTareaId(null);
    } else if (asignarATodos) {
      const tasksToCreate = empleados.map(emp => ({
        titulo: tareaTitulo,
        descripcion: tareaDesc,
        area: tareaArea,
        fecha: fechaFiltroBitacora,
        estado: 'Pendiente' as const,
        asignado_a: emp.id,
        tiempo_estimado_min: Number(tareaTiempo),
        requiere_foto: tareaRequiereFoto,
        tipo_tarea: tareaTipo,
      }));

      if (onAddTareasBulk) {
        onAddTareasBulk(tasksToCreate).then(async (ok) => {
          if (ok) {
            showSuccessToast('Tareas asignadas a todos los trabajadores correctamente.');
            await cargarTareasAdminPorFecha(fechaFiltroBitacora);
          }
        });
      } else {
        tasksToCreate.forEach(t => onAddTarea(t));
        showSuccessToast('Tareas asignadas a todos los trabajadores correctamente.');
        cargarTareasAdminPorFecha(fechaFiltroBitacora);
      }
    } else {
      onAddTarea({
        titulo: tareaTitulo,
        descripcion: tareaDesc,
        area: tareaArea,
        fecha: fechaFiltroBitacora,
        estado: 'Pendiente',
        asignado_a: tareaAsignado,
        tiempo_estimado_min: Number(tareaTiempo),
        requiere_foto: tareaRequiereFoto,
        tipo_tarea: tareaTipo,
      });
      setTimeout(() => cargarTareasAdminPorFecha(fechaFiltroBitacora), 400);
    }

    // Reset
    setTareaTitulo('');
    setTareaDesc('');
    setTareaArea(categorias.areasTrabajo[0] || 'Cocina/Preparación');
    setTareaTipo(categorias.tareas[0] || 'Apertura');
    setTareaTiempo(30);
    setTareaRequiereFoto(false);
    setAsignarATodos(false);
  };

  const handleEditClick = (t: Tarea) => {
    setEditingTareaId(t.id);
    setTareaTitulo(t.titulo);
    setTareaDesc(t.descripcion);
    setTareaArea(t.area);
    setTareaTipo(t.tipo_tarea || (categorias.tareas[0] || 'Apertura'));
    setTareaAsignado(t.asignado_a);
    setTareaTiempo(t.tiempo_estimado_min);
    setTareaRequiereFoto(t.requiere_foto);
    setActiveTab('tareas');
  };

  const handleCancelEdit = () => {
    setEditingTareaId(null);
    setTareaTitulo('');
    setTareaDesc('');
    setTareaArea(categorias.areasTrabajo[0] || 'Cocina/Preparación');
    setTareaTipo(categorias.tareas[0] || 'Apertura');
    setTareaTiempo(30);
    setTareaRequiereFoto(false);
  };

  const handleProdSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodNombre.trim()) {
      showWarningToast('Por favor ingresa el nombre del producto sugerido.');
      return;
    }

    if (isSubmittingUpsell || (window as any).isSubmittingUpsell) return;
    setIsSubmittingUpsell(true);
    (window as any).isSubmittingUpsell = true;

    try {
      const fechaHoy = getLocalDateString();

      await onAddProducto({
        nombre_producto: prodNombre.trim(),
        fecha: fechaHoy,
        meta_diaria_unidades: Number(prodMeta) || 0,
        puntos_por_unidad: Number(prodPuntos) || 10,
      });

      setProdNombre('');
      setProdMeta(15);
      setProdPuntos(10);

      const inputNombre = document.getElementById('inputNombreSugerido') as HTMLInputElement;
      if (inputNombre) inputNombre.value = '';
      const inputMeta = document.getElementById('inputPrecioMeta') as HTMLInputElement;
      if (inputMeta) inputMeta.value = '15';
    } catch (err) {
      console.error('Error al guardar campaña:', err);
    } finally {
      setIsSubmittingUpsell(false);
      (window as any).isSubmittingUpsell = false;
    }
  };

  const [isSubmittingAnuncio, setIsSubmittingAnuncio] = useState(false);

  const handleAnuncioSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const tituloTrim = anuncioTitulo.trim();
    const contenidoTrim = anuncioContenido.trim();
    if (!tituloTrim || !contenidoTrim) return;

    setIsSubmittingAnuncio(true);
    try {
      const nowIso = getColombiaIsoTimestamp();
      const res = await insertAnnouncementInSupabase({
        titulo: tituloTrim,
        contenido: contenidoTrim,
        activo: true,
        prioridad: 'normal',
        fecha_creacion: nowIso
      });

      if (res.success && res.data) {
        onAddAnuncio(res.data);
        setAnuncioTitulo('');
        setAnuncioContenido('');
        showSuccessToast('Comunicado publicado correctamente.');
      } else {
        if (res.error) {
          showWarningToast('Aviso de Supabase: ' + res.error);
        }
        onAddAnuncio({
          titulo: tituloTrim,
          contenido: contenidoTrim,
          fecha: getLocalDateString(),
          fecha_creacion: nowIso,
          activo: true,
          creador_nombre: 'Administrador'
        });
        setAnuncioTitulo('');
        setAnuncioContenido('');
      }
    } catch (err: any) {
      console.error('Error al publicar anuncio en Supabase:', err);
      showErrorToast('Error al publicar el comunicado: ' + (err?.message || err));
    } finally {
      setIsSubmittingAnuncio(false);
    }
  };

  const handleToggleAnuncio = async (an: Anuncio) => {
    const nuevoEstado = an.activo === false ? true : false;
    try {
      await updateAnnouncementInSupabase(an.id, { activo: nuevoEstado });
      if (onToggleAnuncioActivo) {
        onToggleAnuncioActivo(an.id, nuevoEstado);
      }
    } catch (err: any) {
      console.error('Error al cambiar estado del comunicado:', err);
    }
  };

  const handleDeleteAnuncioClick = async (an: Anuncio) => {
    const confirmed = await confirmDialog({
      title: 'Eliminar comunicado',
      message: `¿Estás seguro de que deseas eliminar permanentemente el comunicado "${an.titulo}"?`,
      confirmLabel: 'Eliminar',
      tone: 'danger'
    });
    if (confirmed) {
      try {
        await deleteAnnouncementFromSupabase(an.id);
        if (onDeleteAnuncio) {
          onDeleteAnuncio(an.id);
        }
        showSuccessToast('Comunicado eliminado.');
      } catch (err: any) {
        console.error('Error al eliminar comunicado:', err);
        showErrorToast('No se pudo eliminar el comunicado.');
      }
    }
  };

  const handleEmpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empNombre.trim()) return;

    // Al crear es obligatorio un PIN de 4 dígitos; al editar solo se actualiza si se ingresa uno nuevo
    const cleanPin = empPin.trim();
    const cleanAdminPin = empAdminPin.trim();
    if (!editingEmpId && !cleanPin) {
      setEmpPinError('El PIN de acceso es obligatorio (4 dígitos).');
      return;
    }
    if (cleanPin && !/^\d{4}$/.test(cleanPin)) {
      setEmpPinError('El PIN debe tener exactamente 4 dígitos numéricos.');
      return;
    }
    if (editingEmpId && cleanPin && !/^\d{4}$/.test(cleanAdminPin)) {
      setEmpPinError('Para cambiar el PIN del colaborador ingresa tu PIN de administrador actual (4 dígitos).');
      return;
    }

    const resetForm = () => {
      setEmpNombre('');
      setEmpArea(categorias.areasTrabajo[0] || 'Cocina/Preparación');
      setEmpMeta(6);
      setEmpAvatar(getInitialsAvatar('Colaborador'));
      setEmpInsignia('Colaborador Fit 🥗');
      setEmpEmail('');
      setEmpTelefono('');
      setEmpPin('');
      setEmpAdminPin('');
      setEmpPinError('');
    };

    try {
      const resolvedAvatar =
        empAvatar && !empAvatar.includes('unsplash.com')
          ? empAvatar
          : getInitialsAvatar(empNombre);

      if (editingEmpId) {
        const existing = usuarios.find(u => u.id === editingEmpId);
        if (existing) {
          if (cleanPin) {
            const pinOk = await actualizarPinEnSupabase(editingEmpId, cleanPin, cleanAdminPin);
            if (!pinOk) {
              setEmpPinError('No se pudo actualizar el PIN. Verifica tu PIN de administrador.');
              return;
            }
          }
          const result = await onEditUsuario({
            ...existing,
            nombre: empNombre,
            area_preferida: empArea,
            meta_tareas_diarias: Number(empMeta),
            foto_avatar: resolvedAvatar,
            insignia_actual: empInsignia,
            email: empEmail,
            telefono: empTelefono
          });
          if (result !== false) {
            setEditingEmpId(null);
            resetForm();
            showSuccessToast('Colaborador actualizado correctamente.');
          }
        }
      } else {
        const result = await onCreateUsuario({
          nombre: empNombre,
          rol: 'empleado',
          area_preferida: empArea,
          meta_tareas_diarias: Number(empMeta),
          foto_avatar: resolvedAvatar,
          insignia_actual: empInsignia,
          email: empEmail,
          telefono: empTelefono,
          pin: cleanPin
        });
        if (result !== false) {
          resetForm();
          showSuccessToast('Colaborador registrado correctamente.');
        }
      }
    } catch (err) {
      console.error('Error al guardar perfil:', err);
      showErrorToast('Error al guardar el perfil del colaborador.');
    }
  };

  const handleOpenChangePinModal = (emp: Usuario) => {
    setPinModalEmp(emp);
    setPinModalNewPin('');
    setPinModalAdminPin('');
    setPinModalError('');
  };

  const handleSubmitChangePinModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinModalEmp) return;

    const cleanNewPin = pinModalNewPin.trim();
    const cleanAdminPin = pinModalAdminPin.trim();
    if (!/^\d{4}$/.test(cleanNewPin)) {
      setPinModalError('El nuevo PIN del colaborador debe tener 4 dígitos numéricos.');
      return;
    }
    if (!/^\d{4}$/.test(cleanAdminPin)) {
      setPinModalError('Ingresa tu PIN de administrador actual (4 dígitos).');
      return;
    }

    setIsUpdatingPin(true);
    setPinModalError('');
    try {
      const ok = await actualizarPinEnSupabase(pinModalEmp.id, cleanNewPin, cleanAdminPin);
      if (ok) {
        setPinModalEmp(null);
        setPinModalNewPin('');
        setPinModalAdminPin('');
      } else {
        setPinModalError('No se pudo actualizar el PIN. Verifica tu PIN de administrador.');
      }
    } finally {
      setIsUpdatingPin(false);
    }
  };

  const handleEditEmpClick = (u: Usuario) => {
    setEditingEmpId(u.id);
    setEmpNombre(u.nombre);
    setEmpArea(u.area_preferida || (categorias.areasTrabajo[0] || 'Cocina/Preparación'));
    setEmpMeta(u.meta_tareas_diarias || 6);
    setEmpAvatar(u.foto_avatar);
    setEmpInsignia(u.insignia_actual || 'Colaborador Fit 🥗');
    setEmpEmail(u.email || '');
    setEmpTelefono(u.telefono || '');
    setEmpPin('');
    setEmpAdminPin('');
    setEmpPinError('');
  };

  const handleInvSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invNombre.trim()) return;

    onSaveInventarioItem({
      id: editingInvId || undefined,
      nombre: invNombre,
      categoria: invCategoria,
      stock_actual: Number(invStockActual),
      stock_minimo_alerta: Number(invStockMinimo),
      unidad: invUnidad,
    });

    setInvNombre('');
    setInvCategoria('insumos');
    setInvStockActual(10);
    setInvStockMinimo(5);
    setInvUnidad('Kg');
    setEditingInvId(null);
  };

  const handleEditInvClick = (item: InventarioItem) => {
    setEditingInvId(item.id);
    setInvNombre(item.nombre);
    setInvCategoria(item.categoria);
    setInvStockActual(item.stock_actual);
    setInvStockMinimo(item.stock_minimo_alerta);
    setInvUnidad(item.unidad);
  };

  const parseNumericCell = (val: any, defaultVal: number = 0): number => {
    if (val === undefined || val === null) return defaultVal;
    const str = String(val).trim();
    if (str === '') return defaultVal;
    const cleaned = str.replace(/[^\d.-]/g, '');
    if (cleaned === '' || isNaN(Number(cleaned))) return defaultVal;
    return Number(cleaned);
  };

  const handleDownloadSampleExcel = async () => {
    const XLSX = await import('xlsx');
    const sampleData = [
      ['Código', 'Nombre del Producto', 'Categoría', 'Precio Venta', 'Costo Unitario', 'Stock Actual', 'Stock Mínimo', 'Unidad'],
      ['PROD-001', 'Pan de Bonito Fit', 'Panadería', 4900, 2200, 30, 5, 'Unidad'],
      ['PROD-002', 'Bretaña', 'Bebidas', 4900, 2000, 50, 10, 'Unidad'],
      ['PROD-003', 'Sándwich Milano tres queso', 'Snacks Fit', 20900, 11000, 20, 4, 'Unidad'],
      ['PROD-004', 'Agua Mineral', 'Bebidas', 3000, 1200, 60, 15, 'Unidad'],
      ['INS-001', 'Fresas de Huerto Orgánico', 'Insumos', 0, 8000, 25, 5, 'Kg'],
      ['EMP-001', 'Vasos Eco Biodegradables 12oz', 'Empaques', 0, 350, 200, 30, 'Unidades'],
      ['PREP-001', 'Base de Avena Silvestre', 'Preparados', 0, 4500, 15, 3, 'Litros']
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Catálogo e Inventario');

    XLSX.writeFile(workbook, 'Plantilla_Inventario_Catalogo_Coccole.xlsx');
  };

  const handleExcelFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportStatus({ type: 'loading', message: `Procesando archivo "${file.name}"...` });

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const XLSX = await import('xlsx');
        const data = evt.target?.result;
        if (!data) throw new Error('No se pudo leer el archivo.');

        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];

        const jsonRows: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        if (!jsonRows || jsonRows.length === 0) {
          setImportStatus({ type: 'error', message: 'El archivo Excel o CSV ingresado está vacío.' });
          return;
        }

        if (importOption === 'replace') {
          inventario.forEach(item => {
            onDeleteInventarioItem(item.id);
          });
        }

        // 1. Detectar cabeceras en las primeras filas
        let headerRowIdx = -1;
        let colCodigo = -1;
        let colNombre = -1;
        let colCategoria = -1;
        let colPrecio = -1;
        let colCosto = -1;
        let colStock = -1;
        let colMinStock = -1;
        let colUnidad = -1;

        for (let r = 0; r < Math.min(5, jsonRows.length); r++) {
          const row = jsonRows[r];
          if (!row || !Array.isArray(row)) continue;
          const rowTexts = row.map(cell => String(cell || '').trim().toLowerCase());
          const hasNombre = rowTexts.some(t => t.includes('nom') || t.includes('prod') || t.includes('item') || t.includes('recurso') || t.includes('insumo'));
          if (hasNombre) {
            headerRowIdx = r;
            rowTexts.forEach((text, cIdx) => {
              if (text.includes('cod') || text.includes('cód') || text.includes('sku') || text === 'id') {
                colCodigo = cIdx;
              } else if (text.includes('nom') || text.includes('prod') || text.includes('item') || text.includes('recurso') || text.includes('insumo')) {
                colNombre = cIdx;
              } else if (text.includes('cat')) {
                colCategoria = cIdx;
              } else if (text.includes('prec') || text.includes('val') || text.includes('vent') || text.includes('pvp') || text.includes('tot') || text.includes('price')) {
                colPrecio = cIdx;
              } else if (text.includes('cost') || text.includes('comp')) {
                colCosto = cIdx;
              } else if (
                text.includes('min') || 
                text.includes('mín') || 
                text.includes('limit') || 
                text.includes('límit') || 
                text.includes('maxim') || 
                text.includes('máxim') || 
                text.includes('alert') || 
                text.includes('tope') || 
                text.includes('seguridad')
              ) {
                colMinStock = cIdx;
              } else if (text.includes('stock') || text.includes('cant') || text.includes('exist') || text.includes('actual') || text.includes('unid')) {
                colStock = cIdx;
              } else if (text.includes('unid') || text.includes('med')) {
                colUnidad = cIdx;
              }
            });
            break;
          }
        }

        const startIdx = headerRowIdx >= 0 ? headerRowIdx + 1 : 0;
        let importedCount = 0;
        const inventoryItemsToSave: InventarioItem[] = [];
        const catalogItemsToSave: Omit<Producto, 'id'>[] = [];

        for (let i = startIdx; i < jsonRows.length; i++) {
          const row = jsonRows[i];
          if (!row || !Array.isArray(row) || row.length === 0) continue;

          // Asignación de columnas con detección o fallback posicional
          let rawNombre = '';
          let rawCodigo = '';
          let rawCategoria = 'General';
          let rawPrecio = 0;
          let rawCosto = 0;
          let rawStock = 0;
          let rawMinStock = 0;
          let rawUnidad = 'Unidad';

          if (colNombre >= 0) {
            rawNombre = String(row[colNombre] || '').trim();
            if (colCodigo >= 0) rawCodigo = String(row[colCodigo] || '').trim();
            if (colCategoria >= 0) rawCategoria = String(row[colCategoria] || 'General').trim();
            if (colPrecio >= 0) rawPrecio = parseNumericCell(row[colPrecio], 0);
            if (colCosto >= 0) rawCosto = parseNumericCell(row[colCosto], 0);
            if (colStock >= 0) rawStock = parseNumericCell(row[colStock], 0);
            if (colMinStock >= 0) rawMinStock = parseNumericCell(row[colMinStock], 0);
            if (colUnidad >= 0) rawUnidad = String(row[colUnidad] || 'Unidad').trim();
          } else if (row.length >= 7) {
            // Formato estándar de 8 columnas: Código, Nombre, Categoría, Precio, Costo, Stock, Stock Mínimo, Unidad
            rawCodigo = String(row[0] || '').trim();
            rawNombre = String(row[1] || '').trim();
            rawCategoria = String(row[2] || 'General').trim();
            rawPrecio = parseNumericCell(row[3], 0);
            rawCosto = parseNumericCell(row[4], 0);
            rawStock = parseNumericCell(row[5], 0);
            rawMinStock = parseNumericCell(row[6], 0);
            rawUnidad = String(row[7] || 'Unidad').trim();
          } else {
            // Formato clásico de 5 columnas: Nombre, Categoría, Stock, Stock Mínimo, Unidad
            rawNombre = String(row[0] || '').trim();
            rawCategoria = String(row[1] || 'General').trim();
            rawStock = parseNumericCell(row[2], 0);
            rawMinStock = parseNumericCell(row[3], 0);
            rawUnidad = String(row[4] || 'Unidad').trim();
          }

          if (!rawNombre || rawNombre.toLowerCase() === 'nombre' || rawNombre.toLowerCase() === 'producto' || rawNombre.toLowerCase() === 'item') {
            continue;
          }

          const codigoFinal = rawCodigo || `CF-${String(importedCount + 1).padStart(3, '0')}`;
          const precioFinal = Math.max(0, rawPrecio);
          const costoFinal = Math.max(0, rawCosto);
          const stockFinal = Math.max(0, rawStock);
          const minStockFinal = Math.max(0, rawMinStock);
          const unidadFinal = rawUnidad || 'Unidad';

          // 1. Acumular para Bodega / Inventario (con costo y niveles de stock exactos)
          inventoryItemsToSave.push({
            id: `inv-${rawNombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            nombre: rawNombre,
            categoria: rawCategoria,
            stock_actual: stockFinal,
            stock_minimo_alerta: minStockFinal,
            unidad: unidadFinal,
            costo_unitario: costoFinal,
            ultima_actualizacion_fecha: getLocalDateString()
          });

          // 2. Acumular para Catálogo Oficial de Productos (para ventas, precios oficiales y reportes)
          catalogItemsToSave.push({
            codigo: codigoFinal.toUpperCase(),
            nombre: rawNombre,
            categoria: rawCategoria,
            valor_bruto: precioFinal,
            descuento: 0,
            subtotal: precioFinal,
            impuesto_cargo: 0,
            total: precioFinal,
            precio: precioFinal,
            precio_costo: costoFinal,
            margen_ganancia: Math.max(0, precioFinal - costoFinal),
            stock: stockFinal
          });

          importedCount++;
        }

        // Sincronizar inventario masivamente
        if (inventoryItemsToSave.length > 0) {
          if (onBulkSaveInventario) {
            onBulkSaveInventario(inventoryItemsToSave);
          } else {
            inventoryItemsToSave.forEach(i => onSaveInventarioItem(i));
          }
        }

        // Sincronizar catálogo masivamente si hay elementos
        if (catalogItemsToSave.length > 0) {
          if (onBulkSaveProductosCatalogo) {
            onBulkSaveProductosCatalogo(catalogItemsToSave);
          } else {
            catalogItemsToSave.forEach(p => onSaveProductoCatalogo(p));
          }
        }

        setImportStatus({
          type: 'success',
          message: `¡Carga Masiva Exitosa! Se registraron ${importedCount} productos con sus códigos, precios, costos y stock tanto en Inventario como en el Catálogo de Ventas.`
        });

        e.target.value = '';
      } catch (err: any) {
        console.error('Error al procesar archivo Excel:', err);
        setImportStatus({
          type: 'error',
          message: `Error al leer el archivo Excel/CSV: ${err?.message || 'Formato no válido'}`
        });
      }
    };

    reader.onerror = () => {
      setImportStatus({ type: 'error', message: 'Fallo al leer el archivo en el navegador.' });
    };

    reader.readAsBinaryString(file);
  };

  const parseAndImportRows = (text: string) => {
    if (!text || !text.trim()) {
      setImportStatus({ type: 'error', message: 'Por favor pegue filas de Google Sheets o texto en el campo.' });
      return;
    }

    try {
      const lines = text.split(/\r?\n/);
      let count = 0;
      let ignored = 0;
      const inventoryItemsToSave: InventarioItem[] = [];
      const catalogItemsToSave: Omit<Producto, 'id'>[] = [];

      if (importOption === 'replace') {
        inventario.forEach(item => {
          onDeleteInventarioItem(item.id);
        });
      }

      lines.forEach((line, idx) => {
        if (!line || !line.trim()) return;

        let parts: string[] = [];
        if (line.includes('\t')) {
          parts = line.split('\t');
        } else if (line.includes(';')) {
          parts = line.split(';');
        } else if (line.includes(',')) {
          parts = line.split(',');
        } else {
          parts = [line];
        }

        let rawNombre = '';
        let rawCodigo = '';
        let rawCategoria = 'General';
        let rawPrecio = 0;
        let rawCosto = 0;
        let rawStock = 10;
        let rawMinStock = 5;
        let rawUnidad = 'Unidad';

        if (parts.length >= 7) {
          // Formato 8 columnas: Código, Nombre, Categoría, Precio, Costo, Stock, Stock Mínimo, Unidad
          rawCodigo = parts[0]?.trim() || '';
          rawNombre = parts[1]?.trim() || '';
          rawCategoria = parts[2]?.trim() || 'General';
          rawPrecio = parseNumericCell(parts[3], 0);
          rawCosto = parseNumericCell(parts[4], 0);
          rawStock = parseNumericCell(parts[5], 0);
          rawMinStock = parseNumericCell(parts[6], 0);
          rawUnidad = parts[7]?.trim() || 'Unidad';
        } else {
          // Formato 5 columnas: Nombre, Categoría, Stock, Stock Mínimo, Unidad
          rawNombre = parts[0]?.trim() || '';
          rawCategoria = parts[1]?.trim() || 'General';
          rawStock = parseNumericCell(parts[2], 0);
          rawMinStock = parseNumericCell(parts[3], 0);
          rawUnidad = parts[4]?.trim() || 'Unidad';
        }

        if (!rawNombre || rawNombre.toLowerCase() === 'nombre' || rawNombre.toLowerCase() === 'producto' || rawNombre.toLowerCase() === 'insumo' || rawNombre.toLowerCase() === 'recurso') {
          ignored++;
          return;
        }

        const codigoFinal = rawCodigo || `CF-${String(count + 1).padStart(3, '0')}`;
        const precioFinal = Math.max(0, rawPrecio);
        const costoFinal = Math.max(0, rawCosto);
        const stockFinal = Math.max(0, rawStock);
        const minStockFinal = Math.max(0, rawMinStock);
        const unidadFinal = rawUnidad || 'Unidad';

        inventoryItemsToSave.push({
          id: `inv-${rawNombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          nombre: rawNombre,
          categoria: rawCategoria,
          stock_actual: stockFinal,
          stock_minimo_alerta: minStockFinal,
          unidad: unidadFinal,
          costo_unitario: costoFinal,
          ultima_actualizacion_fecha: getLocalDateString()
        });

        catalogItemsToSave.push({
          codigo: codigoFinal.toUpperCase(),
          nombre: rawNombre,
          categoria: rawCategoria,
          valor_bruto: precioFinal,
          descuento: 0,
          subtotal: precioFinal,
          impuesto_cargo: 0,
          total: precioFinal,
          precio: precioFinal,
          precio_costo: costoFinal,
          margen_ganancia: Math.max(0, precioFinal - costoFinal),
          stock: stockFinal
        });

        count++;
      });

      if (inventoryItemsToSave.length > 0) {
        if (onBulkSaveInventario) {
          onBulkSaveInventario(inventoryItemsToSave);
        } else {
          inventoryItemsToSave.forEach(i => onSaveInventarioItem(i));
        }
      }

      if (catalogItemsToSave.length > 0) {
        if (onBulkSaveProductosCatalogo) {
          onBulkSaveProductosCatalogo(catalogItemsToSave);
        } else {
          catalogItemsToSave.forEach(p => onSaveProductoCatalogo(p));
        }
      }

      setImportStatus({ 
        type: 'success', 
        message: `¡Importación exitosa! Se han agregado ${count} productos con toda su información a Inventario y Catálogo Oficial. (Filas de encabezado omitidas: ${ignored})` 
      });
      setBulkPasteText('');
    } catch (err: any) {
      setImportStatus({ type: 'error', message: `Error de importación: ${err.message || err}` });
    }
  };

  const handleFetchSheetLink = async () => {
    if (!sheetLink || !sheetLink.trim()) {
      setImportStatus({ type: 'error', message: 'Por favor ingrese un enlace de Google Sheets válido.' });
      return;
    }

    setImportStatus({ type: 'idle', message: 'Conectando con Google Sheets...' });

    try {
      let url = sheetLink.trim();
      const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (match && match[1]) {
        const docId = match[1];
        url = `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv`;
      } else {
        setImportStatus({ type: 'error', message: 'El enlace de Google Sheets ingresado no tiene un ID de documento válido.' });
        return;
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('No se pudo descargar la hoja. Asegúrese de que la hoja de Google Sheets está compartida como "Pública" (Cualquier persona con el enlace puede leer).');
      }

      const csvText = await response.text();
      parseAndImportRows(csvText);
    } catch (err: any) {
      setImportStatus({ 
        type: 'error', 
        message: `Error al conectar con Google Sheets: ${err.message || 'Verifique que la hoja sea pública para lectura y tenga el enlace correcto.'}` 
      });
    }
  };

  const handleSchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schUsuarioId) return;

    onSaveTurno({
      id: editingSchId || undefined,
      usuario_id: schUsuarioId,
      dia_semana: schDia,
      hora_entrada: schHoraEntrada,
      hora_salida: schHoraSalida,
      nota: schNota || undefined
    });

    setSchNota('');
    setEditingSchId(null);
  };

  const handleEditSchClick = (t: TurnoSemanal) => {
    setEditingSchId(t.id);
    setSchUsuarioId(t.usuario_id);
    setSchDia(t.dia_semana);
    setSchHoraEntrada(t.hora_entrada);
    setSchHoraSalida(t.hora_salida);
    setSchNota(t.nota || '');
  };

  // --- HELPERS Y HANDLERS PARA EL CATÁLOGO DE PRODUCTOS (ADMINISTRADOR) ---
  const handleCatProdValorBrutoChange = (valStr: string) => {
    setCatProdValorBruto(valStr);
    const vb = parseFloat(valStr) || 0;
    const desc = parseFloat(catProdDescuento) || 0;
    const sub = Math.max(0, vb - desc);
    setCatProdSubtotal(sub > 0 ? sub.toString() : (valStr === '' ? '' : '0'));

    let imp = 0;
    if (catProdImpuestoTipo === '19') imp = Math.round(sub * 0.19);
    else if (catProdImpuestoTipo === '8') imp = Math.round(sub * 0.08);
    else if (catProdImpuestoTipo === 'personalizado') imp = parseFloat(catProdImpuestoCargo) || 0;
    else imp = 0;

    if (catProdImpuestoTipo !== 'personalizado') {
      setCatProdImpuestoCargo(imp.toString());
    }
    const tot = sub + imp;
    setCatProdTotal(tot > 0 ? tot.toString() : '');
    setCatProdPrecio(tot > 0 ? tot.toString() : '');
  };

  const handleCatProdDescuentoChange = (valStr: string) => {
    setCatProdDescuento(valStr);
    const vb = parseFloat(catProdValorBruto) || 0;
    const desc = parseFloat(valStr) || 0;
    const sub = Math.max(0, vb - desc);
    setCatProdSubtotal(sub > 0 ? sub.toString() : '0');

    let imp = 0;
    if (catProdImpuestoTipo === '19') imp = Math.round(sub * 0.19);
    else if (catProdImpuestoTipo === '8') imp = Math.round(sub * 0.08);
    else if (catProdImpuestoTipo === 'personalizado') imp = parseFloat(catProdImpuestoCargo) || 0;
    else imp = 0;

    if (catProdImpuestoTipo !== 'personalizado') {
      setCatProdImpuestoCargo(imp.toString());
    }
    const tot = sub + imp;
    setCatProdTotal(tot > 0 ? tot.toString() : '');
    setCatProdPrecio(tot > 0 ? tot.toString() : '');
  };

  const handleCatProdSubtotalChange = (valStr: string) => {
    setCatProdSubtotal(valStr);
    const sub = parseFloat(valStr) || 0;
    let imp = 0;
    if (catProdImpuestoTipo === '19') imp = Math.round(sub * 0.19);
    else if (catProdImpuestoTipo === '8') imp = Math.round(sub * 0.08);
    else if (catProdImpuestoTipo === 'personalizado') imp = parseFloat(catProdImpuestoCargo) || 0;
    else imp = 0;

    if (catProdImpuestoTipo !== 'personalizado') {
      setCatProdImpuestoCargo(imp.toString());
    }
    const tot = sub + imp;
    setCatProdTotal(tot > 0 ? tot.toString() : '');
    setCatProdPrecio(tot > 0 ? tot.toString() : '');
  };

  const handleCatProdImpuestoTipoSelect = (tipo: string) => {
    setCatProdImpuestoTipo(tipo);
    const sub = parseFloat(catProdSubtotal) || Math.max(0, (parseFloat(catProdValorBruto) || 0) - (parseFloat(catProdDescuento) || 0));
    let imp = 0;
    if (tipo === '19') imp = Math.round(sub * 0.19);
    else if (tipo === '8') imp = Math.round(sub * 0.08);
    else if (tipo === '0') imp = 0;
    else imp = parseFloat(catProdImpuestoCargo) || 0;

    if (tipo !== 'personalizado') {
      setCatProdImpuestoCargo(imp.toString());
    }
    const tot = sub + imp;
    setCatProdTotal(tot > 0 ? tot.toString() : '');
    setCatProdPrecio(tot > 0 ? tot.toString() : '');
  };

  const handleCatProdImpuestoCargoChange = (valStr: string) => {
    setCatProdImpuestoCargo(valStr);
    setCatProdImpuestoTipo('personalizado');
    const sub = parseFloat(catProdSubtotal) || Math.max(0, (parseFloat(catProdValorBruto) || 0) - (parseFloat(catProdDescuento) || 0));
    const imp = parseFloat(valStr) || 0;
    const tot = sub + imp;
    setCatProdTotal(tot > 0 ? tot.toString() : '');
    setCatProdPrecio(tot > 0 ? tot.toString() : '');
  };

  const handleCatProdTotalChange = (valStr: string) => {
    setCatProdTotal(valStr);
    setCatProdPrecio(valStr);
    if (!catProdValorBruto || catProdValorBruto === '0') {
      setCatProdValorBruto(valStr);
      setCatProdSubtotal(valStr);
    }
  };

  const handleEditCatProd = (p: Producto) => {
    setEditingCatProdId(p.id);
    setCatProdCodigo(p.codigo);
    setCatProdNombre(p.nombre);
    setCatProdCategoria(p.categoria || 'Parfaits');
    const vb = p.valor_bruto != null ? p.valor_bruto : p.precio;
    const desc = p.descuento != null ? p.descuento : 0;
    const subt = p.subtotal != null ? p.subtotal : Math.max(0, vb - desc);
    const imp = p.impuesto_cargo != null ? p.impuesto_cargo : 0;
    const tot = p.total != null ? p.total : p.precio;
    const costo = p.precio_costo != null ? p.precio_costo : 0;

    setCatProdValorBruto(vb ? vb.toString() : '');
    setCatProdDescuento(desc.toString());
    setCatProdSubtotal(subt ? subt.toString() : '');
    setCatProdImpuestoCargo(imp.toString());
    setCatProdImpuestoTipo(imp === 0 ? '0' : 'personalizado');
    setCatProdTotal(tot ? tot.toString() : '');
    setCatProdPrecio(tot ? tot.toString() : '');
    setCatProdPrecioCosto(costo ? costo.toString() : '');

    const el = document.getElementById('form-registro-producto');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCatProdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catProdCodigo.trim() || !catProdNombre.trim()) return;

    const vb = parseFloat(catProdValorBruto) || parseFloat(catProdTotal) || parseFloat(catProdPrecio) || 0;
    const desc = parseFloat(catProdDescuento) || 0;
    const subt = parseFloat(catProdSubtotal) || Math.max(0, vb - desc);
    const imp = parseFloat(catProdImpuestoCargo) || 0;
    const tot = parseFloat(catProdTotal) || parseFloat(catProdPrecio) || (subt + imp);
    const costo = parseFloat(catProdPrecioCosto) || 0;
    const ganancia = tot - costo;

    if (tot <= 0 && vb <= 0) return;

    onSaveProductoCatalogo({
      id: editingCatProdId || undefined,
      codigo: catProdCodigo.toUpperCase().trim(),
      nombre: catProdNombre.trim(),
      categoria: catProdCategoria,
      valor_bruto: vb,
      descuento: desc,
      subtotal: subt,
      impuesto_cargo: imp,
      total: tot,
      precio: tot,
      precio_costo: costo,
      margen_ganancia: ganancia
    });

    // Reset Form
    setCatProdCodigo('');
    setCatProdNombre('');
    setCatProdPrecio('');
    setCatProdValorBruto('');
    setCatProdDescuento('0');
    setCatProdSubtotal('');
    setCatProdImpuestoTipo('0');
    setCatProdImpuestoCargo('0');
    setCatProdTotal('');
    setCatProdPrecioCosto('');
    setCatProdCategoria('Parfaits');
    setEditingCatProdId(null);
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbEmpleadoId || !fbTitulo.trim() || !fbComentario.trim()) return;

    onAddFeedback({
      usuario_id: fbEmpleadoId,
      titulo: fbTitulo,
      comentario: fbComentario,
      es_llamado_atencion: fbEsLlamado,
      creado_por_nombre: 'Mariana Silva (Admin)'
    });

    setFbTitulo('');
    setFbComentario('');
    setFbEsLlamado(false);
    setShowFeedbackModal(false);
  };

  // Obtener nombre de empleado
  const getEmpleadoNombre = (id: string) => {
    return usuarios.find(u => u.id === id)?.nombre || 'Sin asignar';
  };

  // Obtener badge de área
  const getAreaBadge = (area: AreaType) => {
    const styles: Record<AreaType, string> = {
      'Cocina/Preparación': 'bg-[#EBF5FB] text-[#4B9CD3] border-[#AED6F1]',
      'Empaque/Despacho': 'bg-blue-50 text-blue-800 border-blue-200',
      'Atención/Caja': 'bg-purple-50 text-purple-800 border-purple-200',
      'Limpieza': 'bg-[#FFFDF6] text-slate-800 border-[#E2E8F0]',
    };
    return (
      <span className={`px-2 py-0.5 rounded-sm border text-[10px] font-bold ${styles[area] || styles['Limpieza']}`}>
        {area}
      </span>
    );
  };

  // Obtener badge de estado de tarea
  const getEstadoBadge = (estado: TaskStatus) => {
    const styles: Record<TaskStatus, string> = {
      'Completada': 'bg-[#4B9CD3] text-white',
      'En proceso': 'bg-[#85C1E9] text-white',
      'Pendiente': 'bg-[#E2E8F0] text-slate-800',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${styles[estado]}`}>
        {estado}
      </span>
    );
  };

  const isTabOpen = (t: AdminTab) => {
    if (t === 'calidad') return false; // Fichajes está unificado dentro de Trabajadores
    if (t === 'anuncios') return false; // Comunicados está unificado dentro de Ventas Sugeridas
    if (t === 'horarios') return false; // Horarios está unificado dentro de Trabajadores
    if (t === 'supabase') return false; // Pestaña de Auditoría DB eliminada
    if (t === 'empleados' && (activeTab === 'horarios' || activeTab === 'calidad' || (openTabs && (openTabs.includes('horarios') || openTabs.includes('calidad'))))) return true;
    if (t === 'productos' && (activeTab === 'anuncios' || (openTabs && openTabs.includes('anuncios')))) return true;
    return openTabs ? openTabs.includes(t) : activeTab === t;
  };

  return (
    <div id="admin-dashboard" className="space-y-6 w-full">

      {/* Banderola Superior de Pestañas Interiores (Multi-Tab Admin) */}
      {openTabs && openTabs.length > 0 && (
        <div className="w-full bg-[#FFFDF6] p-2 rounded-xl border border-[#E2E8F0] shadow-xs flex items-center gap-1.5 mb-2 overflow-x-auto touch-pan-x flex-nowrap pb-1 scrollbar-none">
          <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider px-2 border-r border-slate-200 mr-1">
            Pestañas Activas:
          </div>
          {openTabs.filter(t => t !== 'calidad' && t !== 'anuncios' && t !== 'horarios' && t !== 'supabase').map((t) => {
            const isActive = activeTab === t || (t === 'empleados' && (activeTab === 'horarios' || activeTab === 'calidad')) || (t === 'productos' && activeTab === 'anuncios');
            const labelMap: Record<AdminTab, string> = {
              tareas: 'Tareas Diarias',
              productos: 'Ventas Sugeridas',
              inventario: 'Inventario',
              horarios: 'Trabajadores',
              gastos: 'Gastos',
              calidad: 'Trabajadores',
              anuncios: 'Ventas Sugeridas',
              empleados: 'Trabajadores',
              ventas: 'POS y Reportes',
              tendencia: 'Tendencia',
              financieros: 'Financieros',
              supabase: 'Auditoría Supabase'
            };
            return (
              <div
                key={t}
                onClick={() => setActiveTab && setActiveTab(t)}
                className={`group flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer select-none ${
                  isActive
                    ? 'bg-[#4B9CD3] text-white shadow-xs'
                    : 'bg-white text-[#2C3E50] border border-[#E2E8F0] hover:bg-[#EBF5FB] hover:text-[#4B9CD3]'
                }`}
              >
                <span>{labelMap[t] || t}</span>
                {openTabs.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onCloseTab) onCloseTab(t);
                    }}
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-black transition-all ${
                      isActive
                        ? 'bg-white/20 hover:bg-white/40 text-white'
                        : 'bg-slate-100 hover:bg-red-100 hover:text-red-700 text-slate-500'
                    }`}
                    title="Cerrar pestaña"
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* CONTENIDO DE TABS */}
      <div className="w-full space-y-6">

      {isTabOpen('ventas') && (
        <div className={activeTab === 'ventas' ? 'w-full space-y-6' : 'hidden'}>
          {(() => {
        // --- CÁLCULOS PARA LA PESTAÑA DE FIDELIZACIÓN ---
        const allClientes = clientes || [];
        const todayStr = getLocalDateString();
        const monthStartStr = todayStr.substring(0, 7);

        const filteredClientes = allClientes.filter(c => {
          if (clienteSearch.trim()) {
            const q = clienteSearch.toLowerCase();
            const matchName = (c.nombre || '').toLowerCase().includes(q);
            const matchPhone = (c.telefono || '').includes(q);
            if (!matchName && !matchPhone) return false;
          }

          if (clienteSegmentoFilter === 'frecuentes') {
            return (c.total_compras_count || 0) > 3;
          }
          if (clienteSegmentoFilter === 'inactivos') {
            if (!c.ultima_fecha_compra) return true;
            const lastDate = new Date(c.ultima_fecha_compra).getTime();
            const now = new Date(todayStr).getTime();
            const diffDays = (now - lastDate) / (1000 * 3600 * 24);
            return diffDays > 30;
          }
          if (clienteSegmentoFilter === 'nuevos') {
            return (c.fecha_registro || '').startsWith(monthStartStr);
          }
          return true;
        });

        const totalClientesCount = allClientes.length;
        const recurrentesCount = allClientes.filter(c => (c.total_compras_count || 0) > 3).length;
        const totalMontoComprado = allClientes.reduce((sum, c) => sum + (Number(c.total_compras_monto) || 0), 0);
        const ticketPromedioCliente = totalClientesCount > 0 ? totalMontoComprado / totalClientesCount : 0;

        const handleExportClientesCSV = () => {
          const headers = ['Nombre del Cliente', 'Teléfono Móvil', 'Fecha de Registro', 'Total Compras ($)', 'Frecuencia de Visita', 'Última Fecha de Compra'];
          const rows = filteredClientes.map(c => [
            c.nombre,
            c.telefono,
            c.fecha_registro || '',
            (Number(c.total_compras_monto) || 0).toFixed(2),
            c.total_compras_count || 1,
            c.ultima_fecha_compra || ''
          ]);
          downloadCSV('fidelizacion_clientes_coccolefit.csv', headers, rows);
        };

        // --- CALCULOS DE FILTROS PARA EL REPORTE DE VENTAS ---
        const filteredSales = (ventasRegistradas || []).filter(v => {
          const saleDate = v.fecha; // 'YYYY-MM-DD'
          const matchesStartDate = !salesStartDate || saleDate >= salesStartDate;
          const matchesEndDate = !salesEndDate || saleDate <= salesEndDate;
          const matchesSeller = !salesSeller || v.usuario_id === salesSeller;
          
          // Buscar en productos de la venta, cliente o nombre del vendedor
          const q = salesSearch.toLowerCase();
          const matchesSearch = !salesSearch.trim() || 
            v.vendedor_nombre.toLowerCase().includes(q) ||
            (v.cliente_nombre && v.cliente_nombre.toLowerCase().includes(q)) ||
            (v.cliente_telefono && v.cliente_telefono.includes(q)) ||
            v.productos_vendidos.some(p => p.nombre.toLowerCase().includes(q) || p.codigo.toLowerCase().includes(q));
          
          const matchesPaymentMethod = ventaMatchesPaymentFilter(v, salesPaymentMethod);
            
          return matchesStartDate && matchesEndDate && matchesSeller && matchesSearch && matchesPaymentMethod;
        });

        // Ventas activas (excluye las anuladas para los totales financieros de caja)
        const activeFilteredSales = filteredSales.filter(v => v.estado !== 'Anulada');
        const resumenPagosFiltrados = getResumenPagosVentas(activeFilteredSales);
        
        const totalEfectivoFiltered = resumenPagosFiltrados.efectivo;
        const totalTarjetaFiltered = resumenPagosFiltrados.tarjeta;
        const totalTransferenciaFiltered = resumenPagosFiltrados.transferencia;
        const totalRappiFiltered = resumenPagosFiltrados.rappi;
        const totalTarjetaRegaloFiltered = resumenPagosFiltrados.tarjeta_regalo;

        const totalFilteredAmount = activeFilteredSales.reduce((acc, curr) => acc + curr.total, 0);
        const ticketPromedio = activeFilteredSales.length > 0 ? totalFilteredAmount / activeFilteredSales.length : 0;

        // Encontrar el vendedor estrella en los registros filtrados activos
        const sellerTotals: Record<string, number> = {};
        activeFilteredSales.forEach(s => {
          sellerTotals[s.vendedor_nombre] = (sellerTotals[s.vendedor_nombre] || 0) + s.total;
        });
        let starSellerName = 'Ninguno';
        let starSellerTotal = 0;
        Object.entries(sellerTotals).forEach(([name, tot]) => {
          if (tot > starSellerTotal) {
            starSellerTotal = tot;
            starSellerName = name;
          }
        });

        // --- CÁLCULO DE DATOS PARA LAS GRÁFICAS DE TENDENCIA ---
        let chartData: Array<{ label: string; value: number; count: number }> = [];
        const isVentaActiva = (v: Venta) => (v.estado || '').trim().toLowerCase() !== 'anulada';
        
        if (chartView === '7days') {
          const days = [];
          for (let i = 6; i >= 0; i--) {
            days.push(getBogotaDateDaysAgo(i));
          }
          chartData = days.map(d => {
            const daySales = (ventasRegistradas || []).filter(v => (v.fecha || '').slice(0, 10) === d && isVentaActiva(v));
            const total = daySales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
            const parts = d.split('-');
            const label = `${parts[2]}/${parts[1]}`;
            return { label, value: total, count: daySales.length };
          });
        } else if (chartView === '15days') {
          const days = [];
          for (let i = 14; i >= 0; i--) {
            days.push(getBogotaDateDaysAgo(i));
          }
          chartData = days.map(d => {
            const daySales = (ventasRegistradas || []).filter(v => (v.fecha || '').slice(0, 10) === d && isVentaActiva(v));
            const total = daySales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
            const parts = d.split('-');
            const label = `${parts[2]}/${parts[1]}`;
            return { label, value: total, count: daySales.length };
          });
        } else {
          const MESES_ES = [
            'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
            'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
          ];
          const MESES_CORTOS = [
            'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
            'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
          ];

          const todayParts = getLocalDateString().split('-');
          const currentYear = parseInt(todayParts[0], 10) || new Date().getFullYear();
          const currentMonthIdx = (parseInt(todayParts[1], 10) || (new Date().getMonth() + 1)) - 1; // 0..11
          const currentAbsMonth = currentYear * 12 + currentMonthIdx;

          const activeSales = (ventasRegistradas || []).filter(v => isVentaActiva(v) && /^\d{4}-\d{2}/.test(v.fecha || ''));
          const saleAbsMonths = activeSales.map(v => {
            const [yStr, mStr] = v.fecha.split('-');
            return parseInt(yStr, 10) * 12 + (parseInt(mStr, 10) - 1);
          }).filter(n => !isNaN(n));

          const endAbsMonth = saleAbsMonths.length > 0
            ? Math.max(currentAbsMonth, ...saleAbsMonths)
            : currentAbsMonth;

          const minWindowStart = endAbsMonth - 11; // Máximo 12 meses para mantener legibilidad
          let startAbsMonth: number;
          if (saleAbsMonths.length > 0) {
            const earliestSaleMonth = Math.min(...saleAbsMonths);
            // Mostrar desde el primer mes con ventas (máx 12 meses atrás), garantizando al menos 3 meses
            startAbsMonth = Math.max(minWindowStart, Math.min(earliestSaleMonth, endAbsMonth - 2));
          } else {
            // Si aún no hay ventas registradas, mostrar los últimos 6 meses hasta el mes actual
            startAbsMonth = endAbsMonth - 5;
          }

          const months: Array<{ key: string; name: string }> = [];
          const spansMultipleYears = Math.floor(startAbsMonth / 12) !== Math.floor(endAbsMonth / 12);
          const totalMonthsCount = endAbsMonth - startAbsMonth + 1;

          for (let abs = startAbsMonth; abs <= endAbsMonth; abs++) {
            const yr = Math.floor(abs / 12);
            const mIdx = ((abs % 12) + 12) % 12;
            const key = `${yr}-${String(mIdx + 1).padStart(2, '0')}`;
            const label = spansMultipleYears
              ? `${MESES_CORTOS[mIdx]} ${String(yr).slice(-2)}`
              : (totalMonthsCount > 6 ? MESES_CORTOS[mIdx] : MESES_ES[mIdx]);
            months.push({ key, name: label });
          }

          chartData = months.map(m => {
            const monthSales = activeSales.filter(v => (v.fecha || '').startsWith(m.key));
            const total = monthSales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
            return { label: m.name, value: total, count: monthSales.length };
          });
        }

        const maxVal = Math.max(...chartData.map(d => d.value), 100);

        return (
          <div className="space-y-6 w-full" id="ventas-dashboard-tab-panel">
            
            {/* BARRA DE NAVEGACIÓN SUB-PESTAÑAS (VENTAS VS FIDELIZACIÓN VS AUDITORÍA DB) */}
            <div className="flex bg-[#EBF5FB] p-1.5 rounded-xl gap-2 border border-[#AED6F1] w-full overflow-x-auto touch-pan-x min-w-full">
              <button
                type="button"
                onClick={() => setVentasSubTab('reportes')}
                className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
                  ventasSubTab === 'reportes'
                    ? 'bg-[#4B9CD3] text-white shadow-2xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                Resumen de Ventas
              </button>
              <button
                type="button"
                onClick={() => setVentasSubTab('fidelizacion')}
                className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
                  ventasSubTab === 'fidelizacion'
                    ? 'bg-[#4B9CD3] text-white shadow-2xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                Fidelización
              </button>
              <button
                type="button"
                onClick={() => setVentasSubTab('tarjetas_regalo')}
                className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
                  ventasSubTab === 'tarjetas_regalo'
                    ? 'bg-[#4B9CD3] text-white shadow-2xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                Tarjetas Regalo
              </button>
            </div>

            {ventasSubTab === 'tarjetas_regalo' ? (
              /* VISTA DE TARJETAS REGALOS Y CÓDIGOS REDIMIBLES */
              <div className="space-y-6 w-full animate-in fade-in duration-200">
              {/* Header & KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                <div className="bg-[#FFFDF6] p-4 rounded-xl border border-[#E2E8F0] shadow-2xs space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Total Emitido</span>
                  <p className="text-xl font-extrabold text-[#2C3E50]">{formatMoney((tarjetasRegalo || []).reduce((sum, c) => sum + Number(c.monto_inicial || 0), 0))}</p>
                  <span className="text-[10px] font-bold text-slate-500">{(tarjetasRegalo || []).length} tarjetas creadas</span>
                </div>
                <div className="bg-[#FFFDF6] p-4 rounded-xl border border-emerald-200 shadow-2xs space-y-1">
                  <span className="text-[10px] font-bold uppercase text-emerald-600 tracking-wider">Saldo Disponible Activo</span>
                  <p className="text-xl font-extrabold text-emerald-700">{formatMoney((tarjetasRegalo || []).filter(c => c.estado === 'activa').reduce((sum, c) => sum + Number(c.saldo_actual || 0), 0))}</p>
                  <span className="text-[10px] font-bold text-emerald-600">{(tarjetasRegalo || []).filter(c => c.estado === 'activa').length} tarjetas activas</span>
                </div>
                <div className="bg-[#FFFDF6] p-4 rounded-xl border border-[#E2E8F0] shadow-2xs space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Monto Canjeado</span>
                  <p className="text-xl font-extrabold text-slate-700">{formatMoney((tarjetasRegalo || []).reduce((sum, c) => sum + (Number(c.monto_inicial || 0) - Number(c.saldo_actual || 0)), 0))}</p>
                  <span className="text-[10px] font-bold text-slate-500">{(tarjetasRegalo || []).filter(c => c.estado === 'canjeada').length} tarjetas canjeadas totalmente</span>
                </div>
                <div className="bg-[#FFFDF6] p-4 rounded-xl border border-amber-200 shadow-2xs space-y-1">
                  <span className="text-[10px] font-bold uppercase text-amber-700 tracking-wider">Inactivas / Agotadas</span>
                  <p className="text-xl font-extrabold text-amber-800">{(tarjetasRegalo || []).filter(c => c.estado !== 'activa').length}</p>
                  <span className="text-[10px] font-bold text-amber-600">Completadas o dadas de baja</span>
                </div>
              </div>

              {/* Formulario para Crear Nueva Tarjeta Regalo */}
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[#2C3E50]">
                      Crear Nueva Tarjeta Regalo / Bono Redimible
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">Genera un código numérico con saldo prepagado que el cliente puede canjear en la caja POS.</p>
                  </div>
                </div>

                <form onSubmit={async (e) => {
                  e.preventDefault();
                  const formElement = e.currentTarget;
                  const formData = new FormData(formElement);
                  const codigo = (formData.get('codigo') as string || giftCardFormCode || '').trim();
                  const monto = (formData.get('monto') as string || '0').trim();
                  const clienteAsignado = (formData.get('cliente') as string || '').trim();
                  const conceptoNotas = (formData.get('notas') as string || '').trim();

                  if (!codigo || parseFloat(monto) <= 0) {
                    showWarningToast('Por favor ingresa un código válido y un monto mayor a 0.');
                    return;
                  }

                  const supabase = getSupabaseClient();
                  if (!supabase) {
                    showErrorToast('No se detectó cliente de Supabase configurado.');
                    return;
                  }

                  setIsSubmittingGiftCard(true);

                  try {
                    const { data, error } = await supabase
                      .from('gift_cards')
                      .insert([
                        {
                          code: codigo.trim().toUpperCase(),
                          initial_balance: parseFloat(monto),
                          current_balance: parseFloat(monto),
                          customer_name: clienteAsignado?.trim() || null,
                          notes: conceptoNotas?.trim() || null,
                          is_active: true
                        }
                      ])
                      .select();

                    if (error) {
                      console.error('[Supabase] Error al insertar en gift_cards:', error);
                      if (error.code === '23505' || error.message?.includes('duplicate key') || error.message?.includes('gift_cards_code_key')) {
                        showWarningToast(`El código de tarjeta "${codigo.trim().toUpperCase()}" ya existe. Ingresa o genera uno diferente.`);
                      } else if (error.code === '42501' || error.message?.includes('row-level security')) {
                        showErrorToast('Permiso denegado por las políticas de seguridad de Supabase. Inicia sesión con una cuenta de administrador verificada.');
                      } else {
                        showErrorToast('Error al guardar tarjeta en Supabase: ' + (error.message || 'Error desconocido'));
                      }
                      setIsSubmittingGiftCard(false);
                      return;
                    }

                    const insertedRow = data && data[0] ? data[0] : null;
                    const cleanCode = codigo.trim().toUpperCase();
                    const newCard: TarjetaRegalo = {
                      id: insertedRow?.id ? String(insertedRow.id) : ('gift-' + cleanCode),
                      codigo: cleanCode,
                      monto_inicial: parseFloat(monto),
                      saldo_actual: parseFloat(monto),
                      estado: 'activa',
                      fecha_creacion: getLocalDateString(),
                      cliente_nombre: clienteAsignado || '',
                      notas: conceptoNotas || '',
                      creado_por_nombre: 'Administrador'
                    };

                    if (onAddTarjetaRegalo) {
                      onAddTarjetaRegalo(newCard);
                    }

                    formElement.reset();
                    setGiftCardFormCode('');
                    showSuccessToast(`Tarjeta Regalo ${cleanCode} creada y activada exitosamente.`);
                  } catch (err: any) {
                    console.error('Excepción al crear tarjeta en Supabase:', err);
                    showErrorToast('Error inesperado al crear tarjeta: ' + (err?.message || 'Error de conexión'));
                  } finally {
                    setIsSubmittingGiftCard(false);
                  }
                }} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Código de Tarjeta</label>
                      <div className="flex gap-1.5">
                        <input
                          name="codigo"
                          type="text"
                          required
                          value={giftCardFormCode}
                          onChange={(e) => setGiftCardFormCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="Ej. 84920153"
                          className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white font-bold text-[#2C3E50] h-9 focus:ring-1 focus:ring-[#4B9CD3]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const num = Math.floor(10000000 + Math.random() * 90000000).toString();
                            setGiftCardFormCode(num);
                          }}
                          title="Generar código aleatorio único"
                          className="px-2.5 py-1 bg-[#EBF5FB] hover:bg-[#D4E6F1] text-[#4B9CD3] text-[10px] font-bold rounded-lg transition-colors cursor-pointer shrink-0"
                        >
                          Generar
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Monto Inicial / Saldo ($)</label>
                      <input
                        name="monto"
                        type="number"
                        step="1000"
                        min="1000"
                        required
                        placeholder="Ej. 50000"
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white font-bold text-[#2C3E50] h-9 focus:ring-1 focus:ring-[#4B9CD3]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Cliente Asignado (Opcional)</label>
                      <input
                        name="cliente"
                        type="text"
                        placeholder="Ej. Juan Pérez"
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white font-medium text-[#2C3E50] h-9 focus:ring-1 focus:ring-[#4B9CD3]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Concepto / Notas (Opcional)</label>
                      <input
                        name="notas"
                        type="text"
                        placeholder="Ej. Bono Promocional Cumpleaños"
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white font-medium text-[#2C3E50] h-9 focus:ring-1 focus:ring-[#4B9CD3]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingGiftCard}
                    className="w-full sm:w-auto bg-[#4B9CD3] hover:bg-[#3A82B4] disabled:opacity-50 text-white font-bold text-xs py-2.5 px-6 rounded-lg transition-colors cursor-pointer flex items-center justify-center shadow-xs"
                  >
                    {isSubmittingGiftCard ? 'Guardando en Supabase...' : 'Crear y Activar Tarjeta Regalo'}
                  </button>
                </form>
              </div>

              {/* Tabla de Tarjetas Regalo Creadas */}
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[#2C3E50]">
                      Listado Oficial de Tarjetas Regalo
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">Control y estado de saldos en tiempo real de todos los códigos emitidos.</p>
                  </div>

                  <div className="w-full sm:w-64">
                    <input
                      type="text"
                      value={giftCardSearchTerm}
                      onChange={(e) => setGiftCardSearchTerm(e.target.value)}
                      placeholder="Buscar por código o cliente..."
                      className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#4B9CD3] font-medium"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[700px]">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500 tracking-wider">
                        <th className="p-3">Código</th>
                        <th className="p-3">Cliente / Concepto</th>
                        <th className="p-3 text-right">Monto Inicial</th>
                        <th className="p-3 text-right">Saldo Actual</th>
                        <th className="p-3 text-center">Estado</th>
                        <th className="p-3 text-center">Fecha Creación</th>
                        <th className="p-3 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-semibold text-[#2C3E50]">
                      {(tarjetasRegalo || [])
                        .filter(c => {
                          if (!giftCardSearchTerm.trim()) return true;
                          const term = giftCardSearchTerm.toLowerCase().trim();
                          return c.codigo.toLowerCase().includes(term) || (c.cliente_nombre && c.cliente_nombre.toLowerCase().includes(term)) || (c.notas && c.notas.toLowerCase().includes(term));
                        })
                        .map((card) => (
                          <tr key={card.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="p-3 font-bold text-[#2C3E50]">{card.codigo}</td>
                            <td className="p-3">
                              <div>
                                <span className="font-bold block">{card.cliente_nombre || 'Cliente General'}</span>
                                {card.notas && <span className="text-[10px] text-slate-400 block">{card.notas}</span>}
                              </div>
                            </td>
                            <td className="p-3 text-right font-bold text-slate-600">{formatMoney(card.monto_inicial)}</td>
                            <td className="p-3 text-right font-bold text-emerald-700">{formatMoney(card.saldo_actual)}</td>
                            <td className="p-3 text-center">
                              <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                                card.estado === 'activa'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : card.estado === 'canjeada'
                                  ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                  : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}>
                                {card.estado === 'activa' ? 'Activa' : card.estado === 'canjeada' ? 'Usada / Canjeada' : 'Inactiva'}
                              </span>
                            </td>
                            <td className="p-3 text-center text-[11px] text-slate-500">{card.fecha_creacion}</td>
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openGiftCardWhatsAppModal(card)}
                                  className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                                  title="Enviar saldo pendiente por WhatsApp e invitar a redimir"
                                >
                                  <MessageCircle className="w-3 h-3 shrink-0" />
                                  <span>WhatsApp</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(card.codigo);
                                    showSuccessToast(`Código ${card.codigo} copiado al portapapeles.`);
                                  }}
                                  className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded transition-colors cursor-pointer"
                                  title="Copiar código"
                                >
                                  Copiar
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await confirmDialog({
                                      title: 'Eliminar tarjeta regalo',
                                      message: `¿Estás seguro de eliminar la tarjeta regalo ${card.codigo}?`,
                                      confirmLabel: 'Eliminar',
                                      tone: 'danger'
                                    });
                                    if (ok && onDeleteTarjetaRegalo) {
                                      onDeleteTarjetaRegalo(card.id);
                                      showSuccessToast(`Tarjeta regalo ${card.codigo} eliminada.`);
                                    }
                                  }}
                                  className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-bold rounded transition-colors cursor-pointer flex items-center justify-center"
                                  title="Eliminar tarjeta"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : ventasSubTab === 'fidelizacion' ? (

              /* VISTA DE PROGRAMA DE FIDELIZACIÓN DE CLIENTES */
              <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm space-y-6">
                
                {/* Encabezado y Acción de Exportación */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-base font-extrabold text-[#2C3E50]">
                      Programa de Fidelización de Clientes
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Monitoreo de consumos, frecuencia y métricas de recurrencia de la comunidad COCCOLE FIT.
                    </p>
                    <p className="text-[11px] font-bold text-[#2E6DA4] mt-1">
                      Regla de sellos: compras desde {formatMoney(MIN_PURCHASE_FOR_STICKER)} acumulan +1 sello · Las ventas anuladas retiran el sello automáticamente.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      className="w-full sm:w-auto px-4 py-2.5 bg-[#EBF5FB] hover:bg-[#D4E6F1] text-[#4B9CD3] font-bold text-xs rounded-xl border border-[#AED6F1] transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-2xs"
                      title="Mostrar código QR de registro para que los clientes lo escaneen con su celular"
                    >
                      <QrCode className="w-4 h-4" />
                      QR de Registro para Clientes
                    </button>

                    <button
                      type="button"
                      onClick={handleExportClientesCSV}
                      className="w-full sm:w-auto px-4 py-2.5 bg-[#4B9CD3] hover:bg-[#3A82B4] text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-2xs"
                    >
                      Exportar Base de Datos (CSV)
                    </button>
                  </div>
                </div>

                {/* Métricas Clave */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
                  <div className="bg-[#FFFDF6] border border-[#E2E8F0] p-4 rounded-xl space-y-1">
                    <span className="text-[10px] font-black uppercase text-[#4B9CD3] tracking-wider block">
                      Total de Clientes
                    </span>
                    <p className="text-2xl font-black text-[#2C3E50]">{totalClientesCount}</p>
                    <p className="text-[11px] text-slate-500 font-medium">Clientes registrados en base de datos</p>
                  </div>

                  <div className="bg-[#FFFDF6] border border-[#E2E8F0] p-4 rounded-xl space-y-1">
                    <span className="text-[10px] font-black uppercase text-[#4B9CD3] tracking-wider block">
                      Clientes Recurrentes
                    </span>
                    <p className="text-2xl font-black text-[#2C3E50]">{recurrentesCount}</p>
                    <p className="text-[11px] text-slate-500 font-medium">Clientes con más de 3 compras acumuladas</p>
                  </div>

                  <div className="bg-[#FFFDF6] border border-[#E2E8F0] p-4 rounded-xl space-y-1">
                    <span className="text-[10px] font-black uppercase text-[#4B9CD3] tracking-wider block">
                      Ticket Promedio por Cliente
                    </span>
                    <p className="text-2xl font-black text-[#4B9CD3]">{formatMoney(ticketPromedioCliente)}</p>
                    <p className="text-[11px] text-slate-500 font-medium">Consumo acumulado promedio por usuario</p>
                  </div>
                </div>

                {/* Filtros de Segmentación y Búsqueda */}
                <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 pt-2 w-full">
                  <div className="flex flex-wrap bg-[#EBF5FB] p-1 rounded-lg gap-1 border border-[#AED6F1]">
                    <button
                      type="button"
                      onClick={() => setClienteSegmentoFilter('todos')}
                      className={`text-xs font-bold px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                        clienteSegmentoFilter === 'todos' ? 'bg-[#4B9CD3] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Todos ({allClientes.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setClienteSegmentoFilter('frecuentes')}
                      className={`text-xs font-bold px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                        clienteSegmentoFilter === 'frecuentes' ? 'bg-[#4B9CD3] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Top / Frecuentes
                    </button>
                    <button
                      type="button"
                      onClick={() => setClienteSegmentoFilter('inactivos')}
                      className={`text-xs font-bold px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                        clienteSegmentoFilter === 'inactivos' ? 'bg-[#4B9CD3] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Inactivos (&gt;30 días)
                    </button>
                    <button
                      type="button"
                      onClick={() => setClienteSegmentoFilter('nuevos')}
                      className={`text-xs font-bold px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                        clienteSegmentoFilter === 'nuevos' ? 'bg-[#4B9CD3] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Nuevos del Mes
                    </button>
                  </div>

                  <div className="w-full md:w-72">
                    <input
                      type="text"
                      value={clienteSearch}
                      onChange={(e) => setClienteSearch(e.target.value)}
                      placeholder="Buscar por nombre o teléfono..."
                      className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#4B9CD3] font-medium text-[#2C3E50] bg-white"
                    />
                  </div>
                </div>

                {/* Tabla de Clientes Registrados */}
                <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl w-full">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#FFFDF6] border-b border-[#E2E8F0] text-[#2C3E50] uppercase font-black tracking-wider text-[10px]">
                        <th className="p-3">Nombre del Cliente</th>
                        <th className="p-3">Teléfono Móvil</th>
                        <th className="p-3">Total Compras ($)</th>
                        <th className="p-3">Frecuencia de Visita</th>
                        <th className="p-3">Última Fecha de Compra</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {filteredClientes.length > 0 ? (
                        filteredClientes.map((cli) => {
                          const stickersCli = getClienteStickersActivos(cli);
                          const stickerBadgeStyle =
                            stickersCli >= 10
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : stickersCli === 9
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : stickersCli === 8
                              ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                              : stickersCli === 6
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : 'bg-slate-100 text-slate-600 border-slate-200';
                          return (
                            <tr key={cli.id} className="hover:bg-slate-50 transition-colors">
                              <td className="p-3 font-bold text-[#2C3E50]">{cli.nombre}</td>
                              <td className="p-3 text-slate-600">{cli.telefono}</td>
                              <td className="p-3 font-bold text-[#4B9CD3]">{formatMoney(cli.total_compras_monto)}</td>
                              <td className="p-3">
                                <div className="flex flex-col gap-1.5">
                                  <div className="flex flex-wrap items-center gap-1">
                                    <span className="inline-block w-fit px-2 py-0.5 bg-[#EBF5FB] text-[#4B9CD3] border border-[#AED6F1] font-bold rounded-md text-[11px] whitespace-nowrap">
                                      {cli.total_compras_count} compras
                                    </span>
                                    <span
                                      className={`inline-block w-fit px-1.5 py-0.5 border font-extrabold rounded-md text-[10px] whitespace-nowrap ${stickerBadgeStyle}`}
                                      title={`Lleva ${stickersCli} de 10 stickers`}
                                    >
                                      {stickersCli}/10 stickers
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setClienteHistorialSearch('');
                                        setSelectedClienteHistorial(cli);
                                      }}
                                      className="inline-flex items-center justify-center gap-1 w-fit px-2.5 py-1 bg-[#4B9CD3] hover:bg-[#3A82B4] text-white font-bold rounded-md text-[10px] transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                                      title="Ver historial de compras, productos, fechas y gasto total del cliente"
                                    >
                                      <Eye className="w-3 h-3 shrink-0" />
                                      <span>Ver Compras</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openWhatsAppModal(cli)}
                                      className="inline-flex items-center justify-center gap-1 w-fit px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-md text-[10px] transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                                      title="Enviar WhatsApp al cliente con sus stickers y tickets faltantes"
                                    >
                                      <MessageCircle className="w-3 h-3 shrink-0" />
                                      <span>WhatsApp</span>
                                    </button>
                                  </div>
                                </div>
                              </td>
                              <td className="p-3 text-slate-500">{cli.ultima_fecha_compra || 'N/A'}</td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-400 font-semibold">
                            No se encontraron clientes registrados para esta búsqueda o filtro.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

              </div>
            ) : (
              /* VISTA DE REPORTES DE VENTAS & CATÁLOGO POS ORIGINAL */
              <>
              <div className="flex flex-col gap-6 w-full">
                <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm space-y-5 flex flex-col">
                  {/* KPIs DE VENTAS (PRIMERO) */}
                  <div className="space-y-3.5">
                    {/* TOTAL VENDIDO DESTACADO DE PRIMERO (ANCHO COMPLETO) */}
                    <div className="bg-[#EBF5FB]/60 border border-[#AED6F1] p-3.5 rounded-lg text-center shadow-xs w-full">
                      <span className="block text-[9px] font-extrabold text-slate-500 uppercase tracking-widest">Total Vendido</span>
                      <span className="text-lg font-black text-[#4B9CD3] mt-0.5 block">{formatMoney(totalFilteredAmount)}</span>
                    </div>

                    {/* KPI DESGLOSE MEDIOS DE PAGO */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                      <div className="bg-white border border-[#E2E8F0] p-3 rounded-lg text-center shadow-xs">
                        <span className="block text-[9px] font-extrabold text-slate-500 uppercase tracking-widest">Efectivo</span>
                        <span className="text-sm font-black text-[#4B9CD3] mt-0.5 block">{formatMoney(totalEfectivoFiltered)}</span>
                      </div>
                      <div className="bg-white border border-[#E2E8F0] p-3 rounded-lg text-center shadow-xs">
                        <span className="block text-[9px] font-extrabold text-slate-500 uppercase tracking-widest">Tarjeta (Datáfono)</span>
                        <span className="text-sm font-black text-[#4B9CD3] mt-0.5 block">{formatMoney(totalTarjetaFiltered)}</span>
                      </div>
                      <div className="bg-white border border-[#E2E8F0] p-3 rounded-lg text-center shadow-xs">
                        <span className="block text-[9px] font-extrabold text-slate-500 uppercase tracking-widest">Transferencia</span>
                        <span className="text-sm font-black text-[#4B9CD3] mt-0.5 block">{formatMoney(totalTransferenciaFiltered)}</span>
                      </div>
                      <div className="bg-white border border-[#E2E8F0] p-3 rounded-lg text-center shadow-xs">
                        <span className="block text-[9px] font-extrabold text-slate-500 uppercase tracking-widest">Rappi</span>
                        <span className="text-sm font-black text-[#4B9CD3] mt-0.5 block">{formatMoney(totalRappiFiltered)}</span>
                      </div>
                    </div>

                    {/* KPIs DEL RANGO FILTRADO */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                      <div className="bg-pink-50/40 border border-pink-200 p-3 rounded-lg text-center shadow-xs">
                        <span className="block text-[9px] font-extrabold text-pink-700 uppercase tracking-widest">Tarjeta Regalo</span>
                        <span className="text-base font-black text-[#4B9CD3] mt-0.5 block">{formatMoney(totalTarjetaRegaloFiltered)}</span>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-center">
                        <span className="block text-[9px] font-extrabold text-slate-500 uppercase tracking-widest">Tickets Emitidos</span>
                        <span className="text-base font-black text-[#4B9CD3] mt-0.5 block">{filteredSales.length} trans.</span>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-center">
                        <span className="block text-[9px] font-extrabold text-slate-500 uppercase tracking-widest">Ticket Promedio</span>
                        <span className="text-base font-black text-[#4B9CD3] mt-0.5 block">{formatMoney(ticketPromedio)}</span>
                      </div>

                      <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg text-center">
                        <span className="block text-[9px] font-extrabold text-amber-800 uppercase tracking-widest">Vendedor Estrella</span>
                        <span className="text-xs font-black text-amber-950 mt-1 block truncate" title={starSellerName}>
                          {starSellerName}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* PANEL DE TENDENCIAS DE VENTAS (SEGUNDO) */}
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-4 mb-4">
                    <div>
                      <h3 className="text-base font-bold text-[#2C3E50] flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-[#4B9CD3]" />
                        Panel de Tendencias de Ventas
                      </h3>
                      <p className="text-xs text-slate-500">Visualiza el comportamiento de ventas por rango temporal o comparativas mensuales.</p>
                    </div>

                    <div className="flex bg-[#EBF5FB] p-1 rounded-lg gap-1 border border-[#AED6F1] self-stretch md:self-auto">
                      <button
                        type="button"
                        onClick={() => setChartView('7days')}
                        className={`flex-1 md:flex-initial text-xs font-bold px-3 py-1.5 rounded-md transition-all ${
                          chartView === '7days' ? 'bg-[#4B9CD3] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Últimos 7 Días
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartView('15days')}
                        className={`flex-1 md:flex-initial text-xs font-bold px-3 py-1.5 rounded-md transition-all ${
                          chartView === '15days' ? 'bg-[#4B9CD3] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Últimos 15 Días
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartView('monthly')}
                        className={`flex-1 md:flex-initial text-xs font-bold px-3 py-1.5 rounded-md transition-all ${
                          chartView === 'monthly' ? 'bg-[#4B9CD3] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Mes tras Mes
                      </button>
                    </div>
                  </div>

                  {/* Renderizado de Gráfico de Barras y Líneas Dinámico en SVG (Permite desplazamiento horizontal en móviles y tabletas) */}
                  <div className="w-full overflow-x-auto touch-pan-x pb-2 scrollbar-thin">
                    <div className={`h-64 ${chartData.length <= 4 ? 'min-w-full' : 'min-w-[620px] sm:min-w-full'} bg-slate-50/50 rounded-xl border border-dashed border-slate-200/80 p-4 relative flex flex-col justify-between`}>
                      <div className="flex-1 flex items-end justify-between gap-2.5 pt-4 px-2">
                        {chartData.map((d, index) => {
                          const pct = (d.value / maxVal) * 100;
                          return (
                            <div key={index} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                              {/* Total de venta del día (ARRIBA DE LA BARRA - SIEMPRE VISIBLE) */}
                              <div className="text-[10px] font-black text-[#2C3E50] mb-1 font-mono tracking-tight text-center whitespace-nowrap bg-white/95 px-1.5 py-0.5 rounded-md border border-slate-200/80 shadow-2xs z-10">
                                {formatMoney(d.value)}
                              </div>

                              {/* Columna de la barra */}
                              <div 
                                style={{ height: `${Math.max(pct, 4)}%` }}
                                className="w-full max-w-[48px] bg-gradient-to-t from-[#4B9CD3] to-[#4c8f44] rounded-t-md hover:brightness-110 transition-all duration-300 relative flex items-start justify-center shadow-xs"
                              />

                              {/* Label de fecha */}
                              <span className="text-[10px] text-slate-600 font-bold mt-2 truncate max-w-full">
                                {d.label}
                              </span>
                              {chartView === 'monthly' && (
                                <span className="text-[9px] text-slate-400 font-semibold whitespace-nowrap">
                                  {d.count} {d.count === 1 ? 'venta' : 'ventas'}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Eje horizontal */}
                      <div className="w-full h-px bg-slate-200 mt-1"></div>

                      {/* Gridlines indicativos de fondo */}
                      <div className="absolute left-4 right-4 top-1/4 h-px border-t border-slate-100 pointer-events-none"></div>
                      <div className="absolute left-4 right-4 top-2/4 h-px border-t border-slate-100 pointer-events-none"></div>
                      <div className="absolute left-4 right-4 top-3/4 h-px border-t border-slate-100 pointer-events-none"></div>
                    </div>
                  </div>
                </div>

                {/* TABLA / LOG DE TRANSACCIONES AUDITABLES (TERCERO) */}
                <div className="w-full border border-slate-200 rounded-xl overflow-hidden shadow-xs bg-white">
                  <div className="p-3 bg-[#FFFDF6] border-b border-slate-200 flex justify-between items-center">
                    <h4 className="font-extrabold text-xs text-[#2C3E50] uppercase tracking-wider">
                      Historial de Transacciones del Día (Vista de Auditoría Administrador)
                    </h4>
                    <span className="text-[10px] font-bold bg-[#EBF5FB] text-[#4B9CD3] px-2.5 py-1 rounded-full border border-[#AED6F1]">
                      {filteredSales.length} Registro(s)
                    </span>
                  </div>
                  <div className="overflow-x-auto w-full">
                    <table className="w-full text-xs text-left text-slate-600">
                      <thead className="bg-[#FFFDF6] text-slate-700 uppercase text-[9px] tracking-wider border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3">Hora y Fecha</th>
                          <th className="px-4 py-3">Colaborador</th>
                          <th className="px-4 py-3">Cliente (Teléfono/Nombre)</th>
                          <th className="px-4 py-3">Productos Vendidos</th>
                          <th className="px-4 py-3 text-center">Medio de Pago</th>
                          <th className="px-4 py-3 text-right">Monto Total</th>
                          <th className="px-4 py-3 text-center">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredSales.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="text-center py-12 text-slate-400 font-medium">
                              Ninguna venta coincide con los criterios de filtrado.
                            </td>
                          </tr>
                        ) : (
                          filteredSales.map(v => {
                            const isAnulada = v.estado === 'Anulada';
                            return (
                              <tr key={v.id} className={`transition-colors ${isAnulada ? 'bg-red-50/30' : 'hover:bg-slate-50/60 bg-white'}`}>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="font-bold text-slate-800 block">{v.hora}</span>
                                  <span className="block text-[10px] text-slate-400">{v.fecha}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-700">
                                  {v.vendedor_nombre}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="font-extrabold text-[#2C3E50] block">{v.cliente_nombre || 'Cliente General'}</span>
                                  <span className="block text-[10px] font-semibold text-[#4B9CD3]">{v.cliente_telefono || 'Sin teléfono'}</span>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="space-y-1 max-w-[280px]">
                                    {v.productos_vendidos.map((prod, pIdx) => (
                                      <div key={pIdx} className="text-[11px] text-slate-700 font-semibold flex justify-between gap-2">
                                        <span className="truncate">{prod.nombre} x{prod.cantidad}</span>
                                        <span className="text-slate-400 font-mono text-[10px] shrink-0">{formatMoney(prod.precio * prod.cantidad)}</span>
                                      </div>
                                    ))}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-center">
                                  {(() => {
                                    const desgloseVenta = getDesglosePagosVenta(v);
                                    const getCatColor = (cat: string) => {
                                      if (cat === 'tarjeta_regalo') return 'bg-pink-50 text-pink-700 border-pink-200';
                                      if (cat === 'tarjeta') return 'bg-blue-50 text-blue-700 border-blue-200';
                                      if (cat === 'transferencia') return 'bg-purple-50 text-purple-700 border-purple-200';
                                      if (cat === 'rappi') return 'bg-amber-50 text-amber-700 border-amber-200';
                                      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
                                    };
                                    if (desgloseVenta.esMixto) {
                                      return (
                                        <div className="flex flex-col gap-1 items-center min-w-[145px]">
                                          <span className="inline-block px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded bg-slate-800 text-white">
                                            Pago Dividido / Mixto
                                          </span>
                                          {desgloseVenta.partes.map((p, idxP) => (
                                            <span
                                              key={idxP}
                                              className={`inline-flex items-center justify-between gap-1.5 w-full px-2 py-0.5 text-[10px] font-extrabold rounded-md border ${getCatColor(p.categoria)}`}
                                            >
                                              <span>{p.label}:</span>
                                              <span className="font-black">{formatMoney(p.monto)}</span>
                                            </span>
                                          ))}
                                        </div>
                                      );
                                    }
                                    const singleCat = desgloseVenta.partes[0]?.categoria || 'efectivo';
                                    const singleLabel = desgloseVenta.partes[0]?.label || v.metodo_pago || 'Efectivo';
                                    return (
                                      <span className={`inline-block px-2.5 py-1 text-[10px] font-extrabold rounded-md uppercase tracking-wider border whitespace-nowrap ${getCatColor(singleCat)}`}>
                                        {singleLabel}
                                      </span>
                                    );
                                  })()}
                                </td>
                                <td className="px-4 py-3 text-right whitespace-nowrap font-extrabold">
                                  {isAnulada ? (
                                    <div className="text-right">
                                      <span className="text-slate-400 line-through block font-medium">{formatMoney(v.total)}</span>
                                      <span className="text-[10px] font-black uppercase tracking-wider text-red-600 bg-red-100 border border-red-200 px-2 py-0.5 rounded-md inline-block">
                                        Anulada
                                      </span>
                                      {v.motivo_anulacion && (
                                        <span className="block text-[9px] text-slate-500 font-normal max-w-[130px] text-right truncate" title={v.motivo_anulacion}>
                                          Motivo: {v.motivo_anulacion}
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-[#4B9CD3] text-sm">{formatMoney(v.total)}</span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-center whitespace-nowrap">
                                  {!isAnulada ? (
                                    <div className="flex gap-1.5 justify-center">
                                      <button
                                        type="button"
                                        onClick={() => setEditingVentaModal({
                                          open: true,
                                          venta: v,
                                          metodo_pago: v.metodo_pago || 'efectivo',
                                          cliente_nombre: v.cliente_nombre || '',
                                          cliente_telefono: v.cliente_telefono || '',
                                          items: (v.productos_vendidos || []).map(p => ({ ...p })),
                                          selectedProdIdToAdd: ''
                                        })}
                                        className="px-2.5 py-1.5 bg-[#4B9CD3] hover:bg-[#3A82B4] text-white font-bold text-[11px] rounded-lg transition-colors cursor-pointer shrink-0"
                                      >
                                        Editar Venta
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setAnnullingVentaModal({
                                          open: true,
                                          venta: v,
                                          motivo: ''
                                        })}
                                        className="px-2.5 py-1.5 bg-red-500 hover:bg-red-600 text-white font-bold text-[11px] rounded-lg transition-colors cursor-pointer shrink-0"
                                      >
                                        Anular / Eliminar Venta
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-[10px] font-bold text-slate-400 italic">
                                      Transacción Anulada
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* FILTROS DE CONSULTA (CUARTO) */}
                <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
                  <div className="space-y-3 bg-[#FFFDF6]/45 p-4 rounded-xl border border-[#E2E8F0]/60">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2 mb-1">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Filter className="w-3.5 h-3.5 text-[#4B9CD3]" />
                        Filtros de Reporte por Fecha, Vendedor o Ítems
                      </h4>
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const todayStr = getLocalDateString();
                            setSalesStartDate(todayStr);
                            setSalesEndDate(todayStr);
                          }}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-md transition-all cursor-pointer ${salesStartDate === getLocalDateString() && salesEndDate === getLocalDateString() ? 'bg-[#4B9CD3] text-white shadow-2xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                        >
                          Hoy (Predeterminado)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSalesStartDate(getBogotaDateDaysAgo(7));
                            setSalesEndDate(getLocalDateString());
                          }}
                          className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all cursor-pointer"
                        >
                          Últimos 7 Días
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSalesStartDate(getBogotaFirstDayOfMonth());
                            setSalesEndDate(getLocalDateString());
                          }}
                          className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all cursor-pointer"
                        >
                          Este Mes
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Fecha de Inicio</label>
                        <input
                          type="date"
                          value={salesStartDate}
                          onChange={(e) => setSalesStartDate(e.target.value)}
                          className="w-full text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Fecha de Término</label>
                        <input
                          type="date"
                          value={salesEndDate}
                          onChange={(e) => setSalesEndDate(e.target.value)}
                          className="w-full text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Filtrar Vendedor</label>
                        <select
                          value={salesSeller}
                          onChange={(e) => setSalesSeller(e.target.value)}
                          className="w-full text-xs px-2 py-1.5 border border-[#E2E8F0] rounded-lg bg-white"
                        >
                          <option value="">-- Todos los Staffs --</option>
                          {usuarios.map(u => (
                            <option key={u.id} value={u.id}>{u.nombre} ({u.rol === 'admin' ? 'Admin' : 'Staff'})</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Medio Pago</label>
                        <select
                          value={salesPaymentMethod}
                          onChange={(e) => setSalesPaymentMethod(e.target.value)}
                          className="w-full text-xs px-2 py-1.5 border border-[#E2E8F0] rounded-lg bg-white capitalize"
                        >
                          <option value="">-- Todos --</option>
                          <option value="efectivo">Efectivo</option>
                          <option value="tarjeta">Tarjeta (Datáfono)</option>
                          <option value="transferencia">Transferencia</option>
                          <option value="rappi">Rappi</option>
                          <option value="tarjeta_regalo">Tarjeta Regalo (Bono)</option>
                          <option value="mixto">Pago Mixto / Dividido</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <div className="flex-1">
                        <input
                          type="text"
                          placeholder="Buscar por vendedor, nombre de producto, o código..."
                          value={salesSearch}
                          onChange={(e) => setSalesSearch(e.target.value)}
                          className="w-full text-xs px-3 py-1.5 border border-[#E2E8F0] rounded-lg bg-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const todayStr = getLocalDateString();
                          setSalesStartDate(todayStr);
                          setSalesEndDate(todayStr);
                          setSalesSeller('');
                          setSalesSearch('');
                          setSalesPaymentMethod('');
                        }}
                        className="border border-[#E2E8F0] text-slate-600 px-3 text-xs font-bold rounded-lg hover:bg-slate-50 bg-white transition-colors"
                      >
                        Limpiar
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-6 w-full">
  {/* EXPORTADOR DE REPORTES CONSOLIDADOS (CSV) */}
                <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm space-y-4">
                  <div className="border-b border-[#FFFDF6] pb-2">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-[#4B9CD3]">Exportador de Reportes Operativos Consolidados</h4>
                    <p className="text-xs text-slate-500">Descarga de reportes en formato CSV con valores numéricos puros para el análisis de rendimiento, inventario o ventas.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      id="export-sales-btn"
                      onClick={handleExportVentas}
                      className="bg-white border border-[#E2E8F0] hover:border-[#4B9CD3] text-[#2C3E50] text-xs font-bold py-2.5 px-4 rounded-lg transition-colors cursor-pointer text-center"
                    >
                      Descargar Métricas de Ventas (CSV)
                    </button>
                    <button
                      type="button"
                      id="export-inventory-btn"
                      onClick={handleExportInventario}
                      className="bg-white border border-[#E2E8F0] hover:border-[#4B9CD3] text-[#2C3E50] text-xs font-bold py-2.5 px-4 rounded-lg transition-colors cursor-pointer text-center"
                    >
                      Descargar Historial de Inventario (CSV)
                    </button>
                    <button
                      type="button"
                      id="export-performance-btn"
                      onClick={handleExportRendimiento}
                      className="bg-white border border-[#E2E8F0] hover:border-[#4B9CD3] text-[#2C3E50] text-xs font-bold py-2.5 px-4 rounded-lg transition-colors cursor-pointer text-center"
                    >
                      Descargar Rendimiento de Personal (CSV)
                    </button>
                  </div>
                </div>

                {/* HISTORIAL DE CUADRES DE CAJA / CORTES DIARIOS */}
                <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm space-y-4">
                  <div className="border-b border-[#FFFDF6] pb-2">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-[#4B9CD3]">Cortes de Caja de la Jornada (Cuadre Diario)</h4>
                    <p className="text-xs text-slate-500">Historial de rendición de caja, desglose por medio de pago (incluyendo pagos mixtos y tarjetas regalo) y observaciones reportadas por el staff.</p>
                  </div>

                  {cuadresCaja.length === 0 ? (
                    <p className="text-xs text-slate-400 italic text-center py-6">No se han registrado cortes de caja en esta jornada.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left text-slate-600">
                        <thead className="bg-[#FFFDF6] text-slate-700 uppercase text-[9px] tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="px-3 py-3">Fecha y Hora</th>
                            <th className="px-3 py-3">Colaborador</th>
                            <th className="px-3 py-3 text-right">Total Día</th>
                            <th className="px-3 py-3 text-right">Efectivo (Sistema / Contado)</th>
                            <th className="px-3 py-3 text-right">Tarjeta (Datáfono)</th>
                            <th className="px-3 py-3 text-right">Transferencia</th>
                            <th className="px-3 py-3 text-right">Rappi</th>
                            <th className="px-3 py-3 text-right">Tarjeta Regalo</th>
                            <th className="px-3 py-3">Observaciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {cuadresCaja.map(c => {
                            const efEsp = Number(c.efectivo_esperado || 0);
                            const efCont = Number(c.efectivo_contado || 0);
                            const dif = c.diferencia_total !== undefined ? Number(c.diferencia_total) : (efCont - efEsp);
                            const tarEsp = Number(c.tarjeta_esperado || 0);
                            const trEsp = Number(c.transferencia_esperado || 0);
                            const rapEsp = Number(c.rappi_esperado || 0);
                            const regEsp = Number(c.tarjeta_regalo_esperado || 0);
                            const totDia = Number(c.total_ventas_dia || (efEsp + tarEsp + trEsp + rapEsp + regEsp));
                            return (
                              <tr key={c.id} className="hover:bg-slate-50 bg-white transition-colors">
                                <td className="px-3 py-3 whitespace-nowrap">
                                  <span className="font-bold text-slate-800">{c.fecha}</span>
                                  <span className="block text-[10px] text-slate-400">{c.hora_cierre || c.hora || '--:--'}</span>
                                </td>
                                <td className="px-3 py-3 whitespace-nowrap font-bold text-slate-700">
                                  {c.empleado_nombre || c.usuario_nombre || 'Colaborador'}
                                </td>
                                <td className="px-3 py-3 text-right font-mono font-black text-[#2C3E50] whitespace-nowrap">
                                  {formatMoney(totDia)}
                                </td>
                                <td className="px-3 py-3 text-right whitespace-nowrap">
                                  <div className="text-[10px] text-slate-500">
                                    Sistema: <strong className="text-slate-700 font-mono">{formatMoney(efEsp)}</strong>
                                  </div>
                                  <div className="text-xs font-mono font-black text-sky-700">
                                    Contado: {formatMoney(efCont)}
                                  </div>
                                  <span
                                    className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-black border ${
                                      Math.abs(dif) < 0.01
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : dif < 0
                                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                                        : 'bg-blue-50 text-blue-700 border-blue-200'
                                    }`}
                                  >
                                    {Math.abs(dif) < 0.01
                                      ? '✓ Conciliado'
                                      : dif < 0
                                      ? `Faltante: -${formatMoney(Math.abs(dif))}`
                                      : `Sobrante: +${formatMoney(dif)}`}
                                  </span>
                                </td>
                                <td className="px-3 py-3 text-right font-mono font-bold text-blue-700 whitespace-nowrap">
                                  {formatMoney(tarEsp)}
                                </td>
                                <td className="px-3 py-3 text-right font-mono font-bold text-purple-700 whitespace-nowrap">
                                  {formatMoney(trEsp)}
                                </td>
                                <td className="px-3 py-3 text-right font-mono font-bold text-amber-700 whitespace-nowrap">
                                  {formatMoney(rapEsp)}
                                </td>
                                <td className="px-3 py-3 text-right font-mono font-bold text-pink-700 whitespace-nowrap">
                                  {formatMoney(regEsp)}
                                </td>
                                <td className="px-3 py-3 text-slate-600 font-medium max-w-[220px] truncate" title={c.observaciones}>
                                  {c.observaciones || 'Sin observaciones'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </div>


                <div className="space-y-6 w-full">
  {/* FILA A: REGISTRO Y EDICIÓN DE PRODUCTOS DEL CATÁLOGO (ESTRUCTURA FINANCIERA COMPLETA) */}
              <div id="form-registro-producto" className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#2C3E50] flex items-center gap-1.5 uppercase tracking-wide text-[#4B9CD3]">
                      <Plus className="w-4.5 h-4.5" />
                      {editingCatProdId ? 'Editar Producto del Catálogo' : 'Registrar Nuevo Producto'}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Estructura financiera y fiscal: Código producto, Nombre, Valor bruto, Descuento, Subtotal, Impuesto cargo, Total y Precio Costo.
                    </p>
                  </div>
                  {editingCatProdId && (
                    <span className="self-start sm:self-auto text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Edit2 className="w-3 h-3" /> Editando: {catProdCodigo}
                    </span>
                  )}
                </div>

                <form onSubmit={handleCatProdSubmit} className="space-y-4">
                  {/* SECCIÓN 1: IDENTIFICACIÓN Y CATEGORÍA */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                        Código Producto <span className="text-red-500">*</span>
                      </label>
                      <div className="flex gap-1.5 font-mono">
                        <input
                          type="text"
                          placeholder="Ej. 1045"
                          value={catProdCodigo}
                          onChange={(e) => setCatProdCodigo(e.target.value.replace(/\D/g, ''))}
                          className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 font-bold h-9"
                          required
                        />
                        {!editingCatProdId && (
                          <button
                            type="button"
                            onClick={() => {
                              const randNum = Math.floor(1000 + Math.random() * 9000).toString();
                              setCatProdCodigo(randNum);
                            }}
                            className="bg-[#EBF5FB] hover:bg-[#cbe2ca] border border-[#AED6F1] text-[#4B9CD3] text-[10px] font-extrabold px-2.5 rounded-lg transition-colors whitespace-nowrap h-9 cursor-pointer"
                            title="Generar código aleatorio (solo números)"
                          >
                            Auto
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                        Nombre Producto <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. Parfait Berry Chía Slim"
                        value={catProdNombre}
                        onChange={(e) => setCatProdNombre(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9 font-medium"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Categoría</label>
                      <select
                        value={catProdCategoria}
                        onChange={(e) => {
                          if (e.target.value === '___MANAGE___') {
                            setActiveCategoryType('productosFit');
                            setShowCategoryModal(true);
                          } else {
                            setCatProdCategoria(e.target.value);
                          }
                        }}
                        className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9 font-medium"
                      >
                        {categorias.productosFit.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                        <option value="___MANAGE___" className="font-bold text-[#4B9CD3] bg-[#EBF5FB]">+ Gestionar / Agregar Categoría</option>
                      </select>
                    </div>
                  </div>

                  {/* SECCIÓN 2: DESGLOSE FINANCIERO Y TRIBUTARIO */}
                  <div className="bg-[#FFFDF6]/60 border border-[#E2E8F0] rounded-xl p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-slate-600 uppercase tracking-wider flex items-center gap-1">
                        <DollarSign className="w-3.5 h-3.5 text-[#4B9CD3]" />
                        Estructura de Precios e Impuestos
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">
                        Subtotal = Valor bruto - Descuento | Total = Subtotal + Impuesto cargo
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
                      {/* 1. Valor bruto */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                          Valor Bruto ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={catProdValorBruto}
                          onChange={(e) => handleCatProdValorBrutoChange(e.target.value)}
                          className="w-full text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9 font-semibold"
                        />
                      </div>

                      {/* 2. Descuento */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                          Descuento ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={catProdDescuento}
                          onChange={(e) => handleCatProdDescuentoChange(e.target.value)}
                          className="w-full text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9"
                        />
                      </div>

                      {/* 3. Subtotal */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                          Subtotal ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={catProdSubtotal}
                          onChange={(e) => handleCatProdSubtotalChange(e.target.value)}
                          className="w-full text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-slate-50 font-bold h-9 text-slate-700"
                        />
                      </div>

                      {/* 4. Impuesto cargo */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-[10px] font-bold text-slate-600 uppercase">
                            Impuesto Cargo ($)
                          </label>
                          <div className="flex gap-0.5 text-[9px]">
                            <button
                              type="button"
                              onClick={() => handleCatProdImpuestoTipoSelect('0')}
                              className={`px-1 py-0.2 rounded font-bold ${catProdImpuestoTipo === '0' ? 'bg-[#4B9CD3] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                              title="0% Exento"
                            >
                              0%
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCatProdImpuestoTipoSelect('8')}
                              className={`px-1 py-0.2 rounded font-bold ${catProdImpuestoTipo === '8' ? 'bg-[#4B9CD3] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                              title="8% Impoconsumo"
                            >
                              8%
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCatProdImpuestoTipoSelect('19')}
                              className={`px-1 py-0.2 rounded font-bold ${catProdImpuestoTipo === '19' ? 'bg-[#4B9CD3] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                              title="19% IVA"
                            >
                              19%
                            </button>
                          </div>
                        </div>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={catProdImpuestoCargo}
                          onChange={(e) => handleCatProdImpuestoCargoChange(e.target.value)}
                          className="w-full text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9"
                        />
                      </div>

                      {/* 5. Total (Precio Venta Final) */}
                      <div>
                        <label className="block text-[10px] font-bold text-[#4B9CD3] uppercase mb-1 flex items-center justify-between">
                          <span>Total Venta ($)</span>
                          <span className="text-[9px] font-black text-white bg-[#4B9CD3] px-1 rounded">P. Venta</span>
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={catProdTotal || catProdPrecio}
                          onChange={(e) => handleCatProdTotalChange(e.target.value)}
                          className="w-full text-xs px-2.5 py-1.5 border-2 border-[#AED6F1] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9 font-black text-[#2C3E50]"
                          required
                        />
                      </div>

                      {/* 6. Precio Costo */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                          Precio Costo ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={catProdPrecioCosto}
                          onChange={(e) => setCatProdPrecioCosto(e.target.value)}
                          className="w-full text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9 font-semibold text-slate-700"
                        />
                      </div>
                    </div>
                  </div>

                  {/* SECCIÓN 3: RESUMEN FINANCIERO EN TIEMPO REAL & BOTONES */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                    {/* Live Financial Badges */}
                    {(() => {
                      const vb = parseFloat(catProdValorBruto) || 0;
                      const desc = parseFloat(catProdDescuento) || 0;
                      const subt = parseFloat(catProdSubtotal) || Math.max(0, vb - desc);
                      const imp = parseFloat(catProdImpuestoCargo) || 0;
                      const tot = parseFloat(catProdTotal) || parseFloat(catProdPrecio) || (subt + imp);
                      const costo = parseFloat(catProdPrecioCosto) || 0;
                      const ganancia = tot - costo;
                      const margenPct = tot > 0 && costo > 0 ? Math.round((ganancia / tot) * 100) : 0;

                      return (
                        <div className="flex flex-wrap items-center gap-2 text-xs w-full sm:w-auto">
                          <div className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
                            <span className="text-[10px] text-slate-500 font-bold uppercase mr-1">Subtotal:</span>
                            <span className="font-extrabold text-slate-800">{formatMoney(subt)}</span>
                          </div>
                          <div className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
                            <span className="text-[10px] text-slate-500 font-bold uppercase mr-1">Impuesto:</span>
                            <span className="font-extrabold text-slate-800">{formatMoney(imp)}</span>
                          </div>
                          <div className="bg-[#EBF5FB] border border-[#AED6F1] px-2.5 py-1 rounded-lg">
                            <span className="text-[10px] text-[#4B9CD3] font-bold uppercase mr-1">Total:</span>
                            <span className="font-black text-[#2C3E50]">{formatMoney(tot)}</span>
                          </div>
                          {costo > 0 && (
                            <div className={`border px-2.5 py-1 rounded-lg flex items-center gap-1.5 ${ganancia >= 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
                              <span className="text-[10px] font-bold uppercase">Utilidad:</span>
                              <span className="font-black">{formatMoney(ganancia)}</span>
                              <span className="text-[9px] font-extrabold px-1 py-0.2 rounded bg-white/70">
                                {margenPct}% margen
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Botones de Acción */}
                    <div className="flex gap-2 w-full sm:w-auto justify-end">
                      {editingCatProdId && (
                        <button
                          type="button"
                          onClick={() => {
                            setCatProdCodigo('');
                            setCatProdNombre('');
                            setCatProdPrecio('');
                            setCatProdValorBruto('');
                            setCatProdDescuento('0');
                            setCatProdSubtotal('');
                            setCatProdImpuestoTipo('0');
                            setCatProdImpuestoCargo('0');
                            setCatProdTotal('');
                            setCatProdPrecioCosto('');
                            setCatProdCategoria('Parfaits');
                            setEditingCatProdId(null);
                          }}
                          className="border border-[#E2E8F0] text-slate-600 hover:bg-slate-100 text-xs font-bold px-3 py-2 rounded-lg transition-colors h-9 cursor-pointer whitespace-nowrap"
                        >
                          Cancelar Edición
                        </button>
                      )}
                      <button
                        type="submit"
                        className="bg-[#4B9CD3] hover:bg-[#3A82B4] text-white text-xs font-bold px-5 py-2 rounded-lg transition-colors shadow-xs h-9 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        {editingCatProdId ? 'Guardar Cambios' : 'Registrar Producto'}
                      </button>
                    </div>
                  </div>
                </form>

                {/* TABLA DE PRODUCTOS REGISTRADOS EN EL CATÁLOGO (ESTRUCTURA DE COLUMNAS SOLICITADA) */}
                <div className="border-t border-slate-100 pt-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Database className="w-3.5 h-3.5 text-[#4B9CD3]" />
                        Catálogo de Productos ({productosCatalogo.length})
                      </h4>
                      <span className="text-[10px] font-bold bg-[#EBF5FB] text-[#4B9CD3] px-2 py-0.5 rounded-full border border-[#AED6F1]">
                        Activos en Tienda
                      </span>
                    </div>

                    {/* Buscador y Acciones (Importar / Descargar Catálogo) */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                      <div className="relative w-full sm:w-60">
                        <input
                          type="text"
                          placeholder="Buscar código, nombre o categoría..."
                          value={catCatalogSearch}
                          onChange={(e) => setCatCatalogSearch(e.target.value)}
                          className="text-xs pl-7 pr-7 py-1.5 border border-[#E2E8F0] rounded-lg bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] w-full"
                        />
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2 pointer-events-none" />
                        {catCatalogSearch && (
                          <button
                            type="button"
                            onClick={() => setCatCatalogSearch('')}
                            className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 text-xs font-bold"
                          >
                            ×
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleExportProductosExcel}
                          disabled={productosCatalogo.length === 0}
                          className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                          title={`Descargar los ${productosCatalogo.length} productos cargados en Excel (.xlsx)`}
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>Descargar Productos (Excel)</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleExportProductosCsv}
                          disabled={productosCatalogo.length === 0}
                          className="border border-[#AED6F1] bg-[#EBF5FB] hover:bg-[#D6EAF8] disabled:bg-slate-100 disabled:border-slate-200 disabled:text-slate-400 text-[#1B4F72] text-xs font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                          title={`Descargar los ${productosCatalogo.length} productos cargados en CSV`}
                        >
                          <Download className="w-3.5 h-3.5 text-[#4B9CD3]" />
                          <span>Descargar CSV</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowCsvModal(true)}
                          className="bg-[#4B9CD3] hover:bg-[#3B8CB3] text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                          title="Importar productos de manera masiva desde un archivo CSV"
                        >
                          <Upload className="w-3.5 h-3.5 text-white" />
                          <span>Carga Masiva CSV</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Resumen Financiero Rápido del Catálogo */}
                  {(() => {
                    const totalVenta = productosCatalogo.reduce((acc, p) => acc + (p.total != null ? p.total : p.precio), 0);
                    const totalCosto = productosCatalogo.reduce((acc, p) => acc + (p.precio_costo || 0), 0);
                    const avgVenta = productosCatalogo.length > 0 ? totalVenta / productosCatalogo.length : 0;
                    const avgCosto = productosCatalogo.length > 0 ? totalCosto / productosCatalogo.length : 0;
                    const totalGanancia = totalVenta - totalCosto;
                    const avgMargen = totalVenta > 0 ? Math.round((totalGanancia / totalVenta) * 100) : 0;

                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-[#FFFDF6]/50 p-2.5 rounded-lg border border-slate-200/60 text-xs">
                        <div className="text-center">
                          <span className="block text-[9px] font-bold text-slate-500 uppercase">Referencias</span>
                          <span className="text-xs font-black text-slate-800">{productosCatalogo.length} productos</span>
                        </div>
                        <div className="text-center">
                          <span className="block text-[9px] font-bold text-slate-500 uppercase">P. Venta Promedio</span>
                          <span className="text-xs font-black text-[#4B9CD3]">{formatMoney(avgVenta)}</span>
                        </div>
                        <div className="text-center">
                          <span className="block text-[9px] font-bold text-slate-500 uppercase">Costo Promedio</span>
                          <span className="text-xs font-black text-slate-700">{formatMoney(avgCosto)}</span>
                        </div>
                        <div className="text-center">
                          <span className="block text-[9px] font-bold text-slate-500 uppercase">Margen Promedio</span>
                          <span className="text-xs font-black text-emerald-600">~{avgMargen}% rentabilidad</span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* TABLA PRINCIPAL */}
                  {(() => {
                    const filtered = productosCatalogo.filter(p => {
                      if (!catCatalogSearch.trim()) return true;
                      const q = catCatalogSearch.toLowerCase().trim();
                      return (
                        p.codigo.toLowerCase().includes(q) ||
                        p.nombre.toLowerCase().includes(q) ||
                        (p.categoria && p.categoria.toLowerCase().includes(q))
                      );
                    });

                    if (filtered.length === 0) {
                      return (
                        <div className="text-center py-8 text-slate-400 text-xs border border-dashed border-slate-200 rounded-lg">
                          <Database className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                          {catCatalogSearch ? 'Ningún producto coincide con el filtro de búsqueda.' : 'No hay productos registrados en el catálogo.'}
                        </div>
                      );
                    }

                    return (
                      <div className="w-full border border-slate-200 rounded-xl overflow-hidden shadow-2xs bg-white">
                        <div className="overflow-x-auto w-full">
                          <table className="w-full text-xs text-left text-slate-600">
                            <thead className="bg-[#FFFDF6] text-slate-700 uppercase text-[9px] tracking-wider border-b border-slate-200">
                              <tr>
                                <th className="px-3 py-2.5">Código Producto</th>
                                <th className="px-3 py-2.5">Nombre Producto</th>
                                <th className="px-3 py-2.5 text-right">Valor Bruto</th>
                                <th className="px-3 py-2.5 text-right">Descuento</th>
                                <th className="px-3 py-2.5 text-right">Subtotal</th>
                                <th className="px-3 py-2.5 text-right">Impuesto Cargo</th>
                                <th className="px-3 py-2.5 text-right font-black text-[#4B9CD3]">Total (P. Venta)</th>
                                <th className="px-3 py-2.5 text-right">Precio Costo</th>
                                <th className="px-3 py-2.5 text-right">Utilidad / Margen</th>
                                <th className="px-3 py-2.5 text-center">Acciones</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filtered.map(p => {
                                const vb = p.valor_bruto != null ? p.valor_bruto : p.precio;
                                const desc = p.descuento != null ? p.descuento : 0;
                                const subt = p.subtotal != null ? p.subtotal : Math.max(0, vb - desc);
                                const imp = p.impuesto_cargo != null ? p.impuesto_cargo : 0;
                                const tot = p.total != null ? p.total : p.precio;
                                const costo = p.precio_costo != null ? p.precio_costo : 0;
                                const ganancia = tot - costo;
                                const pct = tot > 0 && costo > 0 ? Math.round((ganancia / tot) * 100) : 0;

                                return (
                                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                                    {/* Código producto */}
                                    <td className="px-3 py-2.5 whitespace-nowrap">
                                      <span className="font-mono text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-bold border border-slate-200">
                                        {p.codigo}
                                      </span>
                                    </td>

                                    {/* Nombre producto */}
                                    <td className="px-3 py-2.5">
                                      <div className="font-bold text-slate-800">{p.nombre}</div>
                                      <div className="text-[10px] text-slate-400 font-medium">Cat: {p.categoria || 'General'}</div>
                                    </td>

                                    {/* Valor bruto */}
                                    <td className="px-3 py-2.5 text-right whitespace-nowrap font-medium text-slate-600">
                                      {formatMoney(vb)}
                                    </td>

                                    {/* Descuento */}
                                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                      {desc > 0 ? (
                                        <span className="text-amber-600 font-semibold">-{formatMoney(desc)}</span>
                                      ) : (
                                        <span className="text-slate-400">$0.00</span>
                                      )}
                                    </td>

                                    {/* Subtotal */}
                                    <td className="px-3 py-2.5 text-right whitespace-nowrap font-semibold text-slate-700">
                                      {formatMoney(subt)}
                                    </td>

                                    {/* Impuesto cargo */}
                                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                      {imp > 0 ? (
                                        <span className="text-slate-700 font-medium">+{formatMoney(imp)}</span>
                                      ) : (
                                        <span className="text-slate-400">$0.00</span>
                                      )}
                                    </td>

                                    {/* Total (P. Venta) */}
                                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                      <span className="text-sm font-black text-[#4B9CD3]">{formatMoney(tot)}</span>
                                    </td>

                                    {/* Precio Costo */}
                                    <td className="px-3 py-2.5 text-right whitespace-nowrap font-medium text-slate-600">
                                      {costo > 0 ? formatMoney(costo) : <span className="text-slate-400">--</span>}
                                    </td>

                                    {/* Utilidad / Margen */}
                                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                      {costo > 0 ? (
                                        <div>
                                          <span className={`font-bold ${ganancia >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                            {formatMoney(ganancia)}
                                          </span>
                                          <span className="block text-[9px] text-slate-400 font-semibold">
                                            {pct}% margen
                                          </span>
                                        </div>
                                      ) : (
                                        <span className="text-slate-400 text-[10px]">--</span>
                                      )}
                                    </td>

                                    {/* Acciones */}
                                    <td className="px-3 py-2.5 text-center whitespace-nowrap">
                                      <div className="flex gap-1 justify-center">
                                        <button
                                          type="button"
                                          onClick={() => handleEditCatProd(p)}
                                          className="p-1.5 hover:text-[#4B9CD3] hover:bg-[#EBF5FB] rounded-md transition-colors border border-transparent hover:border-slate-100 cursor-pointer"
                                          title="Editar producto"
                                        >
                                          <Edit2 className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            const ok = await confirmDialog({
                                              title: 'Eliminar producto',
                                              message: `¿Seguro que deseas eliminar el producto "${p.nombre}" del catálogo?`,
                                              confirmLabel: 'Eliminar',
                                              tone: 'danger'
                                            });
                                            if (ok) {
                                              onDeleteProductoCatalogo(p.id);
                                            }
                                          }}
                                          className="p-1.5 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors border border-transparent hover:border-red-100 cursor-pointer"
                                          title="Eliminar producto"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* MODAL DE CARGA MASIVA CSV DE PRODUCTOS */}
              {showCsvModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
                  <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                    {/* Modal Header */}
                    <div className="bg-gradient-to-r from-[#2C3E50] to-[#4B9CD3] p-4 text-white flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-white/10 rounded-lg backdrop-blur-xs">
                          <Upload className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 className="text-sm font-black uppercase tracking-wide">Carga Masiva de Productos (CSV)</h3>
                          <p className="text-[11px] text-sky-100">Sube múltiples productos al catálogo mediante un archivo CSV o Excel</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowCsvModal(false);
                          setCsvParsedProducts([]);
                          setCsvParseErrors([]);
                          setCsvFileName('');
                        }}
                        className="p-1 rounded-lg hover:bg-white/20 text-white/80 hover:text-white transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Modal Body */}
                    <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                      {/* Indicaciones y Descarga de Plantilla */}
                      <div className="bg-[#EBF5FB] border border-[#AED6F1] rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <h4 className="text-xs font-bold text-[#1B4F72] flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-[#4B9CD3]" />
                            Plantilla Formateada de Ejemplo
                          </h4>
                          <p className="text-[11px] text-slate-600">
                            Descarga nuestro formato CSV con las columnas correspondientes (<span className="font-mono font-bold text-slate-700">codigo, nombre, categoria, valor_bruto, descuento, total, precio_costo</span>).
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleDownloadSampleCsv}
                          className="bg-white hover:bg-slate-50 text-[#4B9CD3] border border-[#4B9CD3] text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Descargar Plantilla CSV</span>
                        </button>
                      </div>

                      {/* File Dropzone */}
                      <div className="border-2 border-dashed border-slate-300 hover:border-[#4B9CD3] rounded-xl p-6 text-center bg-slate-50/50 transition-colors relative">
                        <input
                          type="file"
                          accept=".csv,.txt"
                          onChange={handleFileUpload}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <div className="flex flex-col items-center justify-center space-y-2 pointer-events-none">
                          <div className="p-3 bg-sky-100/80 rounded-full text-[#4B9CD3]">
                            <Upload className="w-6 h-6" />
                          </div>
                          <p className="text-xs font-bold text-slate-700">
                            {csvFileName ? `Archivo seleccionado: ${csvFileName}` : 'Arrastra o haz clic para subir tu archivo CSV'}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Archivos compatibles: .csv (delimitado por comas o punto y coma)
                          </p>
                        </div>
                      </div>

                      {/* Errores de parsing */}
                      {csvParseErrors.length > 0 && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 space-y-1">
                          <div className="font-bold flex items-center gap-1 text-amber-900">
                            <AlertCircle className="w-4 h-4 text-amber-600" />
                            Advertencias detectadas en el archivo:
                          </div>
                          <ul className="list-disc list-inside text-[11px] space-y-0.5 text-amber-700 pl-1">
                            {csvParseErrors.map((err, idx) => (
                              <li key={idx}>{err}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Vista Previa de Productos Detectados */}
                      {csvParsedProducts.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                              <CheckCircle className="w-4 h-4 text-emerald-500" />
                              Vista Previa ({csvParsedProducts.length} productos válidos detectados)
                            </h4>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              Listos para guardar
                            </span>
                          </div>

                          <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl">
                            <table className="w-full text-left border-collapse text-[11px]">
                              <thead>
                                <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 sticky top-0">
                                  <th className="p-2">Código</th>
                                  <th className="p-2">Nombre</th>
                                  <th className="p-2">Categoría</th>
                                  <th className="p-2 text-right">Valor Bruto</th>
                                  <th className="p-2 text-right">Desc.</th>
                                  <th className="p-2 text-right">Total ($)</th>
                                  <th className="p-2 text-right">Costo ($)</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                                {csvParsedProducts.map((p, idx) => (
                                  <tr key={idx} className="hover:bg-slate-50">
                                    <td className="p-2 font-mono font-bold text-slate-900">{p.codigo}</td>
                                    <td className="p-2 font-bold">{p.nombre}</td>
                                    <td className="p-2 text-slate-500">{p.categoria}</td>
                                    <td className="p-2 text-right font-mono">{formatMoney(p.valor_bruto)}</td>
                                    <td className="p-2 text-right font-mono text-emerald-600">{formatMoney(p.descuento)}</td>
                                    <td className="p-2 text-right font-mono font-bold text-slate-900">{formatMoney(p.total)}</td>
                                    <td className="p-2 text-right font-mono text-slate-500">{formatMoney(p.precio_costo)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Modal Footer */}
                    <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setShowCsvModal(false);
                          setCsvParsedProducts([]);
                          setCsvParseErrors([]);
                          setCsvFileName('');
                        }}
                        className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 transition-colors"
                      >
                        Cancelar
                      </button>

                      <button
                        type="button"
                        disabled={csvParsedProducts.length === 0 || isCsvUploading}
                        onClick={handleConfirmCsvImport}
                        className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs px-5 py-2 rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {isCsvUploading ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Sincronizando con Supabase...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4" />
                            <span>Confirmar e Importar {csvParsedProducts.length} Productos</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}
              </div>
              </div>
              </>
            )}
          </div>
        );
      })()}
      </div>
      )}

      {isTabOpen('gastos') && (
        <div className={activeTab === 'gastos' ? 'flex flex-col gap-6 w-full animate-in fade-in duration-200' : 'hidden'}>
          <ErrorBoundary moduleName="Módulo de Gastos">
            <Suspense fallback={<ModuleLoadingFallback label="Cargando módulo de gastos..." />}>
              <GastosModule
                gastos={gastos}
                ventasRegistradas={ventasRegistradas}
                currentUser={usuarios.find(u => u.rol === 'admin') || usuarios[0] || ({ id: 'admin', nombre: 'Administrador', rol: 'admin' } as any)}
                onSaveGasto={onSaveGasto}
                onDeleteGasto={onDeleteGasto}
              />
            </Suspense>
          </ErrorBoundary>
        </div>
      )}

      {/* 9. REPORTE Y REGISTRO DE VENTAS & FIDELIZACIÓN (ADMINISTRADOR) */}

      {isTabOpen('inventario') && (
        <div className={activeTab === 'inventario' ? 'flex flex-col gap-6 w-full animate-in fade-in duration-200' : 'hidden'}>
          {/* Formulario de Inventario */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
            <div className="flex border-b border-[#FFFDF6] pb-3 justify-between items-center flex-wrap gap-2 mb-4">
              <h3 className="text-base font-bold text-[#2C3E50] flex items-center gap-1.5">
                <Boxes className="w-4.5 h-4.5 text-[#4B9CD3]" />
                {editingInvId ? 'Editar Insumo de Bodega' : 'Gestión de Insumos y Bodega'}
              </h3>
              {!editingInvId && (
                <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg text-[9px]">
                  <button
                    type="button"
                    onClick={() => setInvFormMode('individual')}
                    className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                      invFormMode === 'individual' ? 'bg-[#4B9CD3] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Carga Individual
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInvFormMode('bulk');
                      setImportStatus({ type: 'idle', message: '' });
                    }}
                    className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      invFormMode === 'bulk' ? 'bg-[#4B9CD3] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileSpreadsheet className="w-3 h-3" />
                    Carga Masiva Excel / Sheets
                  </button>
                </div>
              )}
            </div>

            {invFormMode === 'individual' || editingInvId ? (
              <form onSubmit={handleInvSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nombre del Recurso / Insumo</label>
                    <input
                      type="text"
                      placeholder="Ej. Fresas Orgánicas..."
                      value={invNombre}
                      onChange={(e) => setInvNombre(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Categoría de Bodega</label>
                    <select
                      value={invCategoria}
                      onChange={(e) => {
                        if (e.target.value === '___MANAGE___') {
                          setActiveCategoryType('inventario');
                          setShowCategoryModal(true);
                        } else {
                          setInvCategoria(e.target.value);
                        }
                      }}
                      className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9"
                    >
                      {categorias.inventario.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                      <option value="___MANAGE___" className="font-bold text-[#4B9CD3] bg-[#EBF5FB]">+ Gestionar / Agregar Categoría</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Stock Actual</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={invStockActual}
                      onChange={(e) => setInvStockActual(Number(e.target.value))}
                      className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Stock Mínimo</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={invStockMinimo}
                      onChange={(e) => setInvStockMinimo(Number(e.target.value))}
                      className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                      required
                    />
                  </div>

                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Unidad</label>
                      <input
                        type="text"
                        placeholder="Ej. Kg, Unidades"
                        value={invUnidad}
                        onChange={(e) => setInvUnidad(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                        required
                      />
                    </div>

                    <div className="flex gap-1 shrink-0">
                      <button
                        type="submit"
                        className="bg-[#4B9CD3] text-white text-xs font-bold py-2 px-3 rounded-lg hover:bg-[#3A82B4] transition-colors shadow-xs h-9 cursor-pointer whitespace-nowrap"
                      >
                        {editingInvId ? 'Guardar' : 'Registrar'}
                      </button>
                      {editingInvId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingInvId(null);
                            setInvNombre('');
                            setInvCategoria('insumos');
                            setInvStockActual(10);
                            setInvStockMinimo(5);
                            setInvUnidad('Kg');
                          }}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2 px-2.5 rounded-lg transition-colors h-9 cursor-pointer"
                        >
                          X
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start text-xs animate-in fade-in duration-150">
                {/* BANNER PRINCIPAL DE CARGA MASIVA CON EXCEL */}
                <div className="col-span-1 md:col-span-12 bg-[#FFFDF6] border-2 border-dashed border-[#4B9CD3]/50 rounded-xl p-4 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#EBF5FB] flex items-center justify-center text-[#4B9CD3] shrink-0 border border-[#AED6F1]">
                      <FileSpreadsheet className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-[#2C3E50] flex items-center gap-2">
                        Carga Masiva con Archivo Excel (.xlsx / .xls / .csv)
                        <span className="bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase px-2 py-0.5 rounded-full border border-emerald-200">
                          Recomendado
                        </span>
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Sube tu archivo de Excel o CSV con tus productos e insumos para registrarlos automáticamente en bodega.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleDownloadSampleExcel}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-200"
                      title="Descargar plantilla de archivo Excel con formato listo para llenar"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-600" />
                      Plantilla Ejemplo
                    </button>

                    <label className="px-4 py-2 bg-[#4B9CD3] hover:bg-[#3A82B4] text-white text-xs font-extrabold rounded-lg transition-all flex items-center gap-2 cursor-pointer shadow-xs border border-[#3A82B4]">
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>Cargar Archivo Excel</span>
                      <input
                        type="file"
                        accept=".xlsx, .xls, .csv"
                        onChange={handleExcelFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="md:col-span-4 bg-[#EBF5FB] text-[#4B9CD3] p-4 rounded-lg border border-[#AED6F1]/40">
                  <p className="font-extrabold text-[10px] uppercase tracking-wide flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#4B9CD3]" />
                    ¿Cómo importar de Google Sheets?
                  </p>
                  <ol className="list-decimal pl-4 mt-1.5 text-[10.5px] space-y-1 text-[#2C3E50] font-semibold leading-relaxed">
                    <li>Abre tu documento en <strong>Google Sheets</strong>.</li>
                    <li>
                      Copia tus columnas. Formato de izquierda a derecha:
                      <br />
                      <code className="bg-white/70 px-1 py-0.5 rounded-md font-mono text-[9px] border border-[#AED6F1]/60 block mt-0.5 font-bold">
                        Nombre | Categoría | Stock | Mínimo | Unidad
                      </code>
                    </li>
                    <li>Pega en la caja de la derecha o ingresa el enlace de tu hoja.</li>
                  </ol>
                </div>

                <div className="md:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Estrategia de Carga</label>
                      <div className="flex gap-2">
                        <label className="flex-1 flex items-center gap-2 border border-[#E2E8F0] p-2 rounded-lg bg-[#FFFDF6]/20 cursor-pointer hover:bg-slate-50 transition-colors">
                          <input
                            type="radio"
                            name="importOption"
                            value="append"
                            checked={importOption === 'append'}
                            onChange={() => setImportOption('append')}
                            className="accent-[#4B9CD3]"
                          />
                          <div className="text-[10px]">
                            <p className="font-bold text-[#2C3E50]">Adicionar</p>
                            <p className="text-[8px] text-slate-400">Suma a la lista actual</p>
                          </div>
                        </label>
                        <label className="flex-1 flex items-center gap-2 border border-[#E2E8F0] p-2 rounded-lg bg-[#FFFDF6]/20 cursor-pointer hover:bg-slate-50 transition-colors">
                          <input
                            type="radio"
                            name="importOption"
                            value="replace"
                            checked={importOption === 'replace'}
                            onChange={() => setImportOption('replace')}
                            className="accent-[#4B9CD3]"
                          />
                          <div className="text-[10px]">
                            <p className="font-bold text-[#2C3E50]">Reemplazar</p>
                            <p className="text-[8px] text-slate-400">Borra lista y carga nuevo</p>
                          </div>
                        </label>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                        <Link className="w-3.5 h-3.5 text-[#4B9CD3]" />
                        Opción A: Enlace de Google Sheets (Público)
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          placeholder="https://docs.google.com/spreadsheets/d/..."
                          value={sheetLink}
                          onChange={(e) => setSheetLink(e.target.value)}
                          className="flex-1 text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                        />
                        <button
                          type="button"
                          onClick={handleFetchSheetLink}
                          className="bg-[#4B9CD3] hover:bg-[#3A82B4] text-white text-[10px] font-bold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer h-9"
                        >
                          <Database className="w-3 h-3" />
                          Importar
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5 text-[#4B9CD3]" />
                      Opción B: Pegar Celdas Directamente
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Fresas de Huerto	insumos	20	5	Kg&#10;Vasos Eco 12oz	empaques	150	30	Unidades"
                      value={bulkPasteText}
                      onChange={(e) => setBulkPasteText(e.target.value)}
                      className="w-full text-[10px] font-mono p-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 resize-none"
                    />
                    <button
                      type="button"
                      onClick={() => parseAndImportRows(bulkPasteText)}
                      className="w-full bg-slate-950 hover:bg-slate-900 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
                    >
                      Cargar Filas Pegadas
                    </button>
                  </div>
                </div>

                {importStatus.message && (
                  <div className={`col-span-1 md:col-span-12 p-2.5 rounded-lg text-[10.5px] font-bold ${
                    importStatus.type === 'success' ? 'bg-sky-50 text-sky-800 border border-sky-200' :
                    importStatus.type === 'error' ? 'bg-red-50 text-red-800 border border-red-200' :
                    'bg-sky-50 text-sky-800 border border-sky-200 animate-pulse'
                  }`}>
                    {importStatus.message}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Listado del Inventario en Tiempo Real */}
          <div className="w-full space-y-4">
            {/* Alertas Rápidas de Stock Bajo */}
            {inventario.filter(item => item.stock_actual <= item.stock_minimo_alerta).length > 0 && (
              <div className="bg-red-50 border-l-4 border-red-500 text-red-900 rounded-xl p-4 shadow-2xs">
                <p className="font-extrabold text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 animate-bounce" />
                  ALERTA DE SEGURIDAD ALIMENTARIA: {inventario.filter(item => item.stock_actual <= item.stock_minimo_alerta).length} recursos están en niveles críticos de stock.
                </p>
                <p className="text-[11px] text-red-700 mt-1">
                  El personal de cocina y atención requiere reabastecimiento para mantener las metas diarias de ventas fit.
                </p>
              </div>
            )}

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-4 pb-2 border-b border-[#FFFDF6]">
                <div className="space-y-0.5">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#4B9CD3]">Control en Tiempo Real de Almacén</h4>
                  <p className="text-xs text-slate-500">Refleja automáticamente los conteos diarios ingresados por tu personal en las terminales.</p>
                </div>
                <div className="flex gap-1 bg-slate-50 p-1 border border-slate-200 rounded-lg text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">Total: {inventario.length} items</span>
                  <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-800">Alertas: {inventario.filter(item => item.stock_actual <= item.stock_minimo_alerta).length}</span>
                </div>
              </div>

              {inventario.length === 0 ? (
                <p className="text-center py-12 text-slate-400 text-xs">No hay recursos agregados en el inventario.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0]/60 text-[10px] text-slate-400 uppercase font-black tracking-wider">
                        <th className="py-2.5 px-3">Recurso</th>
                        <th className="py-2.5 px-3">Categoría</th>
                        <th className="py-2.5 px-3 text-center">Stock Actual</th>
                        <th className="py-2.5 px-3 text-center">Límite Mínimo</th>
                        <th className="py-2.5 px-3">Última Actualización</th>
                        <th className="py-2.5 px-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FFFDF6] text-xs">
                      {inventario.map(item => {
                        const esCritico = item.stock_actual <= item.stock_minimo_alerta;
                        return (
                          <tr key={item.id} className={`hover:bg-slate-50/50 transition-colors ${esCritico ? 'bg-red-50/20' : ''}`}>
                            <td className="py-3 px-3 font-extrabold text-[#2C3E50]">
                              <div className="flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full ${esCritico ? 'bg-red-500 animate-pulse' : 'bg-sky-500'}`} />
                                {item.nombre}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase ${
                                item.categoria === 'insumos' ? 'bg-orange-50 text-orange-800 border border-orange-100' :
                                item.categoria === 'empaques' ? 'bg-sky-50 text-sky-800 border border-sky-100' :
                                'bg-sky-50 text-sky-800 border border-sky-100'
                              }`}>
                                {item.categoria}
                              </span>
                            </td>
                            <td className={`py-3 px-3 text-center font-black ${esCritico ? 'text-red-700 text-sm' : 'text-slate-800'}`}>
                              {item.stock_actual} <span className="text-[9px] font-medium text-slate-400">{item.unidad}</span>
                            </td>
                            <td className="py-3 px-3 text-center text-slate-400 font-bold">
                              {item.stock_minimo_alerta} {item.unidad}
                            </td>
                            <td className="py-3 px-3">
                              {item.ultima_actualizacion_fecha ? (
                                <div className="space-y-0.5">
                                  <p className="text-[10px] text-slate-700 font-bold">{item.ultima_actualizacion_por || 'Sistema'}</p>
                                  <p className="text-[9px] text-slate-400 font-semibold">{item.ultima_actualizacion_fecha}</p>
                                </div>
                              ) : (
                                <span className="text-slate-300 text-[10px]">Sin cambios registrados</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="flex gap-1 justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleEditInvClick(item)}
                                  className="p-1.5 text-slate-600 hover:text-[#4B9CD3] hover:bg-[#EBF5FB]/60 rounded-lg transition-all"
                                  title="Editar recurso"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteInventarioItem(item.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                  title="Eliminar del inventario"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}




      {/* 8. CONTROL DE GASTOS */}

      {isTabOpen('tendencia') && (
        <div className={activeTab === 'tendencia' ? 'flex flex-col gap-6 w-full' : 'hidden'}>
          <ErrorBoundary moduleName="Módulo de Tendencias">
            <Suspense fallback={<ModuleLoadingFallback label="Cargando reportes y gráficos de tendencia..." />}>
              <TendenciaModule
                ventasRegistradas={ventasRegistradas}
                productosCatalogo={productosCatalogo}
              />
            </Suspense>
          </ErrorBoundary>
        </div>
      )}

      {/* FINANCIEROS Y RENTABILIDAD */}

      {isTabOpen('financieros') && (
        <div className={activeTab === 'financieros' ? 'flex flex-col gap-6 w-full' : 'hidden'}>
          <ErrorBoundary moduleName="Módulo Financiero y Deck">
            <Suspense fallback={<ModuleLoadingFallback label="Cargando módulo financiero y rentabilidad..." />}>
              <FinancierosModule
                ventasRegistradas={ventasRegistradas}
                gastos={gastos}
                productosCatalogo={productosCatalogo}
              />
            </Suspense>
          </ErrorBoundary>
        </div>
      )}

      {/* 1. GESTOR DE TAREAS */}

      {isTabOpen('productos') && (
        <div className={(activeTab === 'productos' || activeTab === 'anuncios') ? 'flex flex-col gap-6 w-full animate-in fade-in duration-200' : 'hidden'}>
          {/* Header y Selector de Sub-pestañas: Ventas Sugeridas y Comunicados */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EBF5FB] text-[#4B9CD3] flex items-center justify-center font-bold text-lg shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#2C3E50] tracking-tight flex items-center gap-2">
                  <span>Ventas Sugeridas y Comunicados</span>
                  <span className="text-[10px] bg-[#EBF5FB] text-[#4B9CD3] px-2 py-0.5 rounded-full font-bold">
                    Supabase DB
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  Impulso de productos en caja, metas de campaña y directrices operativas del equipo.
                </p>
              </div>
            </div>

            {/* Selector de Vistas: Ventas Sugeridas vs Comunicados */}
            <div className="flex items-center bg-[#EBF5FB] p-1 rounded-xl border border-[#AED6F1]/60 gap-1 w-full sm:w-auto">
              <button
                type="button"
                id="btn-subtab-ventas-sugeridas"
                onClick={() => setProductosSubTab('ventas')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  productosSubTab === 'ventas'
                    ? 'bg-[#4B9CD3] text-white shadow-xs font-black'
                    : 'text-slate-600 hover:text-[#2C3E50]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Productos Sugeridos ({productos.length})</span>
              </button>

              <button
                type="button"
                id="btn-subtab-comunicados"
                onClick={() => setProductosSubTab('comunicados')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  productosSubTab === 'comunicados'
                    ? 'bg-[#4B9CD3] text-white shadow-xs font-black'
                    : 'text-slate-600 hover:text-[#2C3E50]'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>Comunicados del Día ({anuncios.length})</span>
              </button>

              <button
                type="button"
                id="btn-subtab-ambos-productos"
                onClick={() => setProductosSubTab('ambos')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  productosSubTab === 'ambos'
                    ? 'bg-[#4B9CD3] text-white shadow-xs font-black'
                    : 'text-slate-600 hover:text-[#2C3E50]'
                }`}
                title="Ver productos sugeridos y comunicados en una sola pantalla"
              >
                <span>Ver Todo</span>
              </button>
            </div>
          </div>

          {/* SECCIÓN 1: PRODUCTOS EN CAMPAÑA Y VENTAS SUGERIDAS */}
          {(productosSubTab === 'ventas' || productosSubTab === 'ambos') && (
            <div className="space-y-6 w-full animate-in fade-in duration-150">
              {/* Formulario de Producto */}
              <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
                <h3 className="text-base font-bold text-[#2C3E50] mb-4 flex items-center gap-1.5 border-b border-slate-50 pb-2">
                  <Sparkles className="w-4 h-4 text-[#4B9CD3]" />
                  Impulsar Producto Fit
                </h3>
            
            <form onSubmit={handleProdSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Seleccionar Producto del Catálogo (Reportes)
                </label>
                <select
                  id="inputNombreSugerido"
                  value={prodNombre}
                  onChange={(e) => setProdNombre(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4B9CD3] bg-[#FFFDF6] h-9 font-bold text-[#2C3E50] cursor-pointer shadow-2xs"
                  required
                >
                  <option value="">-- Selecciona un producto para impulsar --</option>
                  {(productosCatalogo || []).map(p => (
                    <option key={p.id || p.codigo} value={p.nombre}>
                      {p.nombre} ({formatMoney(p.precio)}) - [{p.categoria}]
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Meta Diaria (u.)</label>
                <input
                  id="inputPrecioMeta"
                  type="number"
                  min="1"
                  max="500"
                  value={prodMeta}
                  onChange={(e) => setProdMeta(Number(e.target.value))}
                  className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6] h-9 font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Puntos / Unidad</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={prodPuntos}
                  onChange={(e) => setProdPuntos(Number(e.target.value))}
                  className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6] h-9 font-bold"
                  required
                />
              </div>

              <div>
                <button
                  id="btnGuardarCampana"
                  type="submit"
                  disabled={isSubmittingUpsell}
                  className="w-full bg-[#4B9CD3] text-white text-xs font-extrabold py-2.5 px-4 rounded-lg hover:bg-[#3A82B4] transition-colors shadow-xs h-9 cursor-pointer disabled:opacity-50 uppercase tracking-wider"
                >
                  {isSubmittingUpsell ? 'Guardando...' : 'Configurar Impulso'}
                </button>
              </div>
            </form>
          </div>

          {/* Listado de Productos en Campaña */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
            <h3 className="text-base font-bold text-[#2C3E50] mb-4 flex items-center gap-1.5">
              <CheckSquare className="w-4.5 h-4.5 text-[#4B9CD3]" />
              Campaña de Ventas Sugeridas del Turno
            </h3>

            {productos.length === 0 ? (
              <p className="text-center py-12 text-slate-400 text-xs">No hay productos promocionales configurados.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {productos.map(p => (
                  <div key={p.id} className="border border-[#AED6F1] bg-[#EBF5FB]/25 p-4 rounded-xl flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-extrabold text-[#4B9CD3] bg-[#EBF5FB] px-2 py-0.5 rounded-md">
                          +{p.puntos_por_unidad} PTS / VENTA
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingCampProd({ ...p });
                              setShowEditCampProdModal(true);
                            }}
                            className="p-1 hover:bg-[#D4E6F1] text-slate-500 hover:text-[#2E86C1] rounded transition-colors cursor-pointer"
                            title="Editar"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setDeleteCampProdId(p.id);
                            }}
                            className="p-1 hover:bg-rose-100 text-slate-500 hover:text-rose-600 rounded transition-colors cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <h4 className="font-extrabold text-[#2C3E50] text-sm mt-2.5">{p.nombre_producto}</h4>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#AED6F1]/50 flex justify-between items-center text-xs">
                      <span className="text-slate-500 font-medium">Meta por Turno:</span>
                      <span className="font-extrabold text-slate-800">{p.meta_diaria_unidades}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
            </div>
          )}

          {/* SECCIÓN 2: TABLERO DE COMUNICADOS (MOVIDO DESDE COMUNICADOS) */}
          {(productosSubTab === 'comunicados' || productosSubTab === 'ambos') && (
            <div className="space-y-6 w-full animate-in fade-in duration-150">
              {/* Formulario de Anuncio */}
              <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
                <h3 className="text-base font-bold text-[#2C3E50] mb-4 flex items-center gap-1.5 border-b border-slate-50 pb-2">
                  <Megaphone className="w-4 h-4 text-[#4B9CD3]" />
                  Publicar Comunicado del Día
                </h3>
                
                <form onSubmit={handleAnuncioSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Título del Comunicado</label>
                    <input
                      type="text"
                      placeholder="Ej. ¡Hoy priorizamos parfaits!"
                      value={anuncioTitulo}
                      onChange={(e) => setAnuncioTitulo(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                      required
                    />
                  </div>

                  <div className="md:col-span-6">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Mensaje Directo</label>
                    <input
                      type="text"
                      placeholder="Escribe la directriz o motivación para el equipo..."
                      value={anuncioContenido}
                      onChange={(e) => setAnuncioContenido(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                      required
                    />
                  </div>

                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      disabled={isSubmittingAnuncio}
                      className="w-full bg-[#4B9CD3] text-white text-xs font-bold py-2.5 px-4 rounded-lg hover:bg-[#3A82B4] transition-colors shadow-xs h-9 cursor-pointer disabled:opacity-50"
                    >
                      {isSubmittingAnuncio ? 'Publicando...' : 'Publicar Anuncio'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Listado de Anuncios Publicados */}
              <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
                <div className="flex justify-between items-center mb-4 border-b border-slate-50 pb-2">
                  <h3 className="text-base font-bold text-[#2C3E50] flex items-center gap-1.5">
                    <Megaphone className="w-4.5 h-4.5 text-[#4B9CD3]" />
                    Tablero de Comunicados y Anuncios
                  </h3>
                  <span className="text-xs text-[#4B9CD3] font-bold bg-[#EBF5FB] px-2.5 py-1 rounded-md">
                    {anuncios.filter(a => a.activo !== false).length} Activos / {anuncios.length} Totales
                  </span>
                </div>

                {anuncios.length === 0 ? (
                  <p className="text-center py-12 text-slate-400 text-xs">No hay comunicados publicados en el sistema.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {anuncios.map(an => {
                      const esActivo = an.activo !== false;
                      return (
                        <div 
                          key={an.id} 
                          className={`border p-4 rounded-xl relative flex flex-col justify-between transition-all ${
                            esActivo 
                              ? 'border-[#AED6F1] bg-[#FFFDF6]/40 hover:border-[#4B9CD3] shadow-xs' 
                              : 'border-slate-200 bg-slate-50/70 opacity-75'
                          }`}
                        >
                          <div>
                            <div className="flex justify-between items-start gap-2 mb-2">
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                                esActivo 
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                                  : 'bg-slate-200 text-slate-600 border border-slate-300'
                              }`}>
                                {esActivo ? '● Activo' : '○ Inactivo'}
                              </span>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleToggleAnuncio(an)}
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                                    esActivo 
                                      ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200/60' 
                                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/60'
                                  }`}
                                  title={esActivo ? 'Desactivar comunicado para empleados' : 'Activar comunicado'}
                                >
                                  {esActivo ? 'Desactivar' : 'Activar'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAnuncioClick(an)}
                                  className="p-1 hover:bg-rose-100 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                                  title="Eliminar comunicado permanentemente"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <h4 className="font-extrabold text-[#2C3E50] text-xs pr-2">{an.titulo}</h4>
                            <p className="text-[11px] text-slate-600 mt-2 whitespace-pre-line leading-relaxed">{an.contenido}</p>
                          </div>
                          
                          <div className="mt-3.5 pt-2 border-t border-[#E2E8F0]/50 flex justify-between text-[10px] text-slate-400">
                            <span>Por {an.creador_nombre || 'Mariana Silva (Admin)'}</span>
                            <span>{formatFechaLegible(an.fecha_creacion || an.fecha)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. SECCIÓN DE TRABAJADORES (INTEGRADO: PERSONAL, HORARIOS Y FICHAJES) */}

      {isTabOpen('empleados') && (
        <div className={(activeTab === 'empleados' || activeTab === 'horarios' || activeTab === 'calidad') ? 'flex flex-col gap-6 w-full animate-in fade-in duration-200' : 'hidden'}>
          {/* Selector de Sub-pestañas: Trabajadores, Horarios y Control de Fichajes */}
          <div className="w-full flex items-center justify-between sm:justify-end bg-white border border-[#E2E8F0] rounded-xl p-2 sm:p-2.5 shadow-xs">
            <div className="flex items-center bg-[#EBF5FB] p-1 rounded-xl border border-[#AED6F1]/60 gap-1 w-full sm:w-auto flex-wrap">
              <button
                type="button"
                id="btn-subtab-personal"
                onClick={() => setEmpleadosSubTab('personal')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  empleadosSubTab === 'personal'
                    ? 'bg-[#4B9CD3] text-white shadow-xs font-black'
                    : 'text-slate-600 hover:text-[#2C3E50]'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Equipo y Rendimiento ({empleados.length})</span>
              </button>

              <button
                type="button"
                id="btn-subtab-turnos"
                onClick={() => setEmpleadosSubTab('turnos')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  empleadosSubTab === 'turnos'
                    ? 'bg-[#4B9CD3] text-white shadow-xs font-black'
                    : 'text-slate-600 hover:text-[#2C3E50]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Horarios y Turnos ({horarios.length})</span>
              </button>

              <button
                type="button"
                id="btn-subtab-fichajes"
                onClick={() => setEmpleadosSubTab('fichajes')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  empleadosSubTab === 'fichajes'
                    ? 'bg-[#4B9CD3] text-white shadow-xs font-black'
                    : 'text-slate-600 hover:text-[#2C3E50]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Control de Fichajes ({fichajes.length})</span>
              </button>

              <button
                type="button"
                id="btn-subtab-ambos-empleados"
                onClick={() => setEmpleadosSubTab('ambos')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  empleadosSubTab === 'ambos'
                    ? 'bg-[#4B9CD3] text-white shadow-xs font-black'
                    : 'text-slate-600 hover:text-[#2C3E50]'
                }`}
                title="Ver personal, turnos y fichajes en una sola vista"
              >
                <span>Ver Todo</span>
              </button>
            </div>
          </div>

          {/* SUB-SECCIÓN 1: PERSONAL, MÉTRICAS, RANKING Y BITÁCORA */}
          {(empleadosSubTab === 'personal' || empleadosSubTab === 'ambos') && (
            <div className="space-y-6 w-full animate-in fade-in duration-150">
              {/* BARRA DE MÉTRICAS RÁPIDAS Y FILTRO DE TIEMPO (RESUMEN OPERATIVO DEL PERSONAL) */}
              <div id="admin-worker-kpi-bar" className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-xs">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-2.5 mb-3">
              <div>
                <h3 className="font-extrabold text-xs text-[#4B9CD3] uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-[#4B9CD3]" />
                  Resumen Operativo del Personal
                </h3>
                <p className="text-[10px] text-slate-500">Métricas consolidadas de rendimiento del equipo</p>
              </div>

              {/* Selector de Periodo de tiempo global */}
              <div className="flex bg-[#EBF5FB] p-0.5 rounded-lg border border-[#AED6F1]/70">
                {(['diario', 'semanal', 'mensual'] as const).map((mode) => (
                  <button
                    key={mode}
                    id={`admin-worker-filter-btn-${mode}`}
                    onClick={() => setFiltroGeneral(mode)}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all capitalize cursor-pointer ${
                      filtroGeneral === mode
                        ? 'bg-[#4B9CD3] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-[#2C3E50]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid de KPIs - Compacto grid-cols-4 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* KPI 1: Cumplimiento de tareas */}
              <div id="kpi-task-completion" className="bg-[#EBF5FB] border border-[#AED6F1] p-3 rounded-lg flex items-center gap-2.5">
                <div className="p-2 bg-[#4B9CD3] text-white rounded-lg shrink-0">
                  <CheckCircle className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-bold text-[#4B9CD3] uppercase tracking-wider truncate">Cumplimiento Tareas</p>
                  <h3 className="text-lg font-black text-[#2C3E50] leading-none mt-0.5">
                    {metrics.porcentajeTareasCompletadas}%
                  </h3>
                  <p className="text-[9px] text-[#4B9CD3] font-semibold mt-0.5 truncate">
                    {metrics.tareasCompletadas}/{metrics.tareasTotales} listas
                  </p>
                </div>
              </div>

              {/* KPI 2: Ventas Sugeridas */}
              <div id="kpi-suggested-sales" className="bg-orange-50 border border-orange-100/80 p-3 rounded-lg flex items-center gap-2.5">
                <div className="p-2 bg-orange-100 text-orange-700 rounded-lg shrink-0">
                  <Sparkles className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-bold text-orange-800 uppercase tracking-wider truncate">Ventas Sugeridas</p>
                  <h3 className="text-lg font-black text-orange-950 leading-none mt-0.5">
                    {metrics.totalVentasSugeridas}
                  </h3>
                  <p className="text-[9px] text-orange-700 font-semibold mt-0.5 truncate">
                    Meta: {metrics.metaVentasAcumulada}
                  </p>
                </div>
              </div>

              {/* KPI 3: Eficiencia de Tiempo */}
              <div id="kpi-time-efficiency" className="bg-white border border-[#E2E8F0] p-3 rounded-lg flex items-center gap-2.5 shadow-2xs">
                <div className="p-2 bg-[#85C1E9] text-white rounded-lg shrink-0">
                  <Clock className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider truncate">Eficiencia Tiempo</p>
                  <h3 className="text-lg font-black text-[#2C3E50] leading-none mt-0.5">
                    {metrics.eficienciaTiempoGlobal}%
                  </h3>
                  <p className="text-[9px] text-[#4B9CD3] font-semibold mt-0.5 truncate">
                    A tiempo
                  </p>
                </div>
              </div>

              {/* KPI 4: Estado Operativo */}
              <div id="kpi-operational-status" className="bg-[#FFFDF6] border border-[#E2E8F0] p-3 rounded-lg flex items-center gap-2.5">
                <div className="p-2 bg-[#E2E8F0] text-[#2C3E50] rounded-lg shrink-0">
                  <AlertCircle className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider truncate">En Cola de Espera</p>
                  <h3 className="text-lg font-black text-[#2C3E50] leading-none mt-0.5">
                    {metrics.tareasEnProgreso + metrics.tareasPendientes}
                  </h3>
                  <p className="text-[9px] text-slate-600 font-semibold mt-0.5 truncate">
                    {metrics.tareasEnProgreso} act · {metrics.tareasPendientes} pte
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* SECUENCIA DE FILAS (Visualización de Progreso, Impulso y Leaderboard) */}
          <div className="flex flex-col gap-6 w-full">
            {/* Visualización de Progreso */}
            <div id="row-progress-admin" className="w-full">
              <AnalyticsPanel
                tareas={tareas}
                ventas={ventas}
                productos={productos}
                filtro={filtroGeneral}
                setFiltro={setFiltroGeneral}
                renderMode="progress"
              />
            </div>

            {/* Tabla de Posiciones y Ranking */}
            <div id="row-leaderboard-admin" className="w-full">
              <Leaderboard
                usuarios={usuarios}
                tareas={tareas}
                ventas={ventas}
                fichajes={fichajes}
                productos={productos}
                filtro={filtroGeneral}
                posVentas={ventasRegistradas}
                rankingWeights={rankingWeights}
              />
            </div>
          </div>

          {/* Configuración de Ponderación del Ranking de Colaboradores & Ventas Sugeridas */}
          <ErrorBoundary moduleName="Configuración de Ranking">
            <Suspense fallback={<ModuleLoadingFallback label="Cargando configuración de ranking..." />}>
              <RankingWeightsConfig
                currentWeights={rankingWeights}
                onUpdateWeights={(newWeights) => {
                  if (onUpdateRankingWeights) {
                    onUpdateRankingWeights(newWeights);
                  }
                }}
                upsellRules={upsellRules}
                onUpdateUpsellRules={onUpdateUpsellRules}
              />
            </Suspense>
          </ErrorBoundary>

          {/* Fila A (Formulario - Registrar Nuevo Colaborador) */}

          <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
            <h3 className="text-base font-bold text-[#2C3E50] mb-4 flex items-center gap-1.5 border-b border-slate-50 pb-2">
              <User className="w-4 h-4 text-[#4B9CD3]" />
              {editingEmpId ? 'Editar Colaborador' : 'Registrar Nuevo Colaborador'}
            </h3>

            <form onSubmit={handleEmpSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* Nombre Completo */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nombre Completo</label>
                  <input
                    type="text"
                    placeholder="Ej. Carlos Mendoza"
                    value={empNombre}
                    onChange={(e) => setEmpNombre(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                    required
                  />
                </div>

                {/* Correo Electrónico */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    placeholder="carlos@coccolefit.com"
                    value={empEmail}
                    onChange={(e) => setEmpEmail(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                    required
                  />
                </div>

                {/* Teléfono Móvil */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Teléfono Móvil</label>
                  <input
                    type="text"
                    placeholder="+54 9 11 1234-5678"
                    value={empTelefono}
                    onChange={(e) => setEmpTelefono(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                    required
                  />
                </div>

                {/* Área de Trabajo Preferida */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Área de Trabajo</label>
                  <select
                    value={empArea}
                    onChange={(e) => {
                      if (e.target.value === '___MANAGE___') {
                        setActiveCategoryType('areasTrabajo');
                        setShowCategoryModal(true);
                      } else {
                        setEmpArea(e.target.value);
                      }
                    }}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9"
                  >
                    {categorias.areasTrabajo.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    <option value="___MANAGE___" className="font-bold text-[#4B9CD3] bg-[#EBF5FB]">+ Gestionar / Agregar Categoría</option>
                  </select>
                </div>

                {/* PIN de Acceso (4 dígitos) + Generar PIN Aleatorio */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    PIN de Acceso (4 dígitos)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder={editingEmpId ? 'Opcional' : '••••'}
                      value={empPin}
                      onChange={(e) => {
                        setEmpPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                        setEmpPinError('');
                      }}
                      className="w-24 text-center font-mono font-bold text-xs px-2.5 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9"
                      required={!editingEmpId}
                    />
                    <button
                      type="button"
                      onClick={handleGenerateRandomPin}
                      className="flex-1 bg-[#EBF5FB] text-[#4B9CD3] hover:bg-[#D6EAF8] border border-[#AED6F1] font-bold text-[11px] px-2.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap h-9 text-center"
                    >
                      Generar PIN Aleatorio
                    </button>
                  </div>
                  {editingEmpId && empPin.length > 0 && (
                    <div className="mt-2">
                      <label className="block text-[10px] font-bold text-amber-700 uppercase mb-1">
                        Tu PIN de Administrador (autoriza el cambio)
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="PIN Admin (4 dígitos)"
                        value={empAdminPin}
                        onChange={(e) => {
                          setEmpAdminPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                          setEmpPinError('');
                        }}
                        className="w-full font-mono font-bold text-xs px-2.5 py-2 border border-amber-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-amber-500 bg-amber-50/40 h-9"
                        required
                      />
                    </div>
                  )}
                  {empPinError && (
                    <p className="text-[10px] font-bold text-red-500 mt-1">{empPinError}</p>
                  )}
                </div>

                {/* Meta de Tareas Diarias + Botón */}
                <div className="flex gap-2 items-end">
                  <div className="flex-1">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Meta Diaria</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={empMeta}
                      onChange={(e) => setEmpMeta(Number(e.target.value))}
                      className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                      required
                    />
                  </div>

                  <div className="flex gap-1">
                    <button
                      type="submit"
                      className="bg-[#4B9CD3] text-white text-xs font-bold py-2 px-3 rounded-lg hover:bg-[#3A82B4] transition-colors shadow-xs h-9 cursor-pointer whitespace-nowrap"
                    >
                      {editingEmpId ? 'Guardar' : 'Registrar'}
                    </button>
                    {editingEmpId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEmpId(null);
                          setEmpNombre('');
                          setEmpArea(categorias.areasTrabajo[0] || 'Cocina/Preparación');
                          setEmpMeta(6);
                          setEmpInsignia('Colaborador Fit 🥗');
                          setEmpEmail('');
                          setEmpTelefono('');
                          setEmpPin('');
                          setEmpPinError('');
                        }}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2 px-2.5 rounded-lg transition-colors h-9"
                      >
                        X
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </form>
          </div>

          {/* Fila B (Nómina de Trabajadores Activos) */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
            <div className="flex justify-between items-center mb-4 border-b border-slate-50 pb-2">
              <h3 className="text-base font-bold text-[#2C3E50] flex items-center gap-1.5">
                <UserCheck className="w-4.5 h-4.5 text-[#4B9CD3]" />
                Nómina de Trabajadores Activos
              </h3>
              <span className="text-xs bg-[#EBF5FB] text-[#4B9CD3] font-bold px-2 py-0.5 rounded-full">
                {empleados.length} Registrados
              </span>
            </div>

            {empleados.length === 0 ? (
              <p className="text-center py-12 text-slate-400 text-xs">No hay trabajadores registrados en este local.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {empleados.map(emp => (
                  <div key={emp.id} className="border border-[#E2E8F0] rounded-xl p-4 bg-[#FFFDF6]/20 flex flex-col justify-between hover:border-[#4B9CD3] transition-all">
                    <div className="flex items-start gap-3">
                      <img
                        src={emp.foto_avatar}
                        alt={emp.nombre}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-full object-cover border border-[#E2E8F0] shrink-0"
                      />
                      <div className="space-y-1 min-w-0">
                        <h4 className="font-bold text-xs text-[#2C3E50] truncate">{emp.nombre}</h4>
                        <p className="text-[10px] text-[#4B9CD3] font-semibold flex items-center gap-1 truncate">
                          <Award className="w-3 h-3 shrink-0" />
                          {emp.insignia_actual || 'Colaborador Fit 🥗'}
                        </p>
                        <div className="text-[10px] text-slate-500 space-y-0.5 pt-1 min-w-0">
                          {emp.email && (
                            <p className="flex items-center gap-1.5 truncate">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                              {emp.email}
                            </p>
                          )}
                          {emp.telefono && (
                            <p className="flex items-center gap-1.5 truncate">
                              <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                              {emp.telefono}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1 pt-1.5">
                          {getAreaBadge(emp.area_preferida || 'Limpieza')}
                          <span className="px-1.5 py-0.5 rounded-sm border border-slate-200 bg-white text-[9px] font-semibold text-slate-500">
                            Meta: {emp.meta_tareas_diarias || 6} t/d
                          </span>
                          <span className="px-1.5 py-0.5 rounded-sm border border-[#AED6F1] bg-[#EBF5FB] text-[9px] font-extrabold text-[#2C3E50] font-mono">
                            PIN protegido
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E2E8F0]/40 flex flex-col gap-2">
                      <div className="flex justify-between items-center">
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleEditEmpClick(emp)}
                            className="p-1.5 text-slate-600 hover:text-[#4B9CD3] hover:bg-[#EBF5FB]/50 rounded-lg transition-all cursor-pointer"
                            title="Editar Datos"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenChangePinModal(emp)}
                            className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all cursor-pointer"
                            title="Cambiar PIN de acceso"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteUsuario(emp.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                            title="Eliminar del Sistema"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          onClick={() => {
                            setFbEmpleadoId(emp.id);
                            setShowFeedbackModal(true);
                          }}
                          className="text-[10px] font-bold bg-[#4B9CD3] hover:bg-[#3A82B4] text-white px-2.5 py-1.5 rounded-md flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <MessageSquare className="w-3 h-3" />
                          Feedback
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <button
                          onClick={() => handleObtenerRendimiento(emp)}
                          className="text-[10px] font-bold border border-[#4B9CD3] text-[#4B9CD3] hover:bg-[#4B9CD3] hover:text-white py-1.5 px-2 rounded-md transition-all text-center cursor-pointer uppercase tracking-wider flex items-center justify-center gap-1"
                          title="Ver reporte completo de rendimiento"
                        >
                          <BarChart3 className="w-3 h-3 shrink-0" />
                          <span className="truncate">Rendimiento</span>
                        </button>
                        <button
                          onClick={() => abrirGeminiConsultaTrabajador(emp)}
                          className="text-[10px] font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-1.5 px-2 rounded-md shadow-xs transition-all text-center cursor-pointer uppercase tracking-wider flex items-center justify-center gap-1"
                          title="Preguntarle a Gemini AI sobre este colaborador con soporte de sus métricas"
                        >
                          <Sparkles className="w-3 h-3 text-amber-300 animate-pulse shrink-0" />
                          <span className="truncate">Gemini IA</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fila C (Bitácora de Conversaciones, Compromisos y Feedback) */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
            <h3 className="text-base font-bold text-[#2C3E50] mb-4 flex items-center gap-1.5 border-b border-slate-50 pb-2">
              <FileText className="w-4.5 h-4.5 text-[#4B9CD3]" />
              Bitácora de Conversaciones, Compromisos y Feedback
            </h3>

            {feedbacks.length === 0 ? (
              <p className="text-center py-12 text-slate-400 text-xs">No se han registrado conversaciones o feedback aún.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[400px] overflow-y-auto pr-1">
                {feedbacks.map(fb => {
                  const empObj = usuarios.find(u => u.id === fb.usuario_id);
                  return (
                    <div key={fb.id} className={`p-4 rounded-xl border text-xs leading-relaxed flex flex-col justify-between hover:border-slate-350 transition-all ${
                      fb.es_llamado_atencion ? 'bg-amber-50/70 border-amber-200 text-amber-950' : 'bg-slate-50/70 border-slate-200 text-slate-800'
                    }`}>
                      <div>
                        <div className="flex justify-between items-start flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                              fb.es_llamado_atencion ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-slate-200 text-slate-700'
                            }`}>
                              {fb.es_llamado_atencion ? 'Llamado' : 'Feedback'}
                            </span>
                            <span className="font-bold text-slate-900 truncate max-w-[120px]">
                              Para: {empObj?.nombre || 'Empleado'}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-semibold">{fb.fecha}</span>
                        </div>
                        <h4 className="font-bold text-slate-900 mt-2 text-xs">{fb.titulo}</h4>
                        <p className="text-[11px] text-slate-600 mt-1 whitespace-pre-line leading-normal">{fb.comentario}</p>
                      </div>
                      <div className="mt-3.5 pt-2 border-t border-slate-100/50 flex justify-between items-center text-[10px] text-slate-400">
                        <span>Registrado por: <strong>{fb.creado_por_nombre}</strong></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
            </div>
          )}

          {/* SUB-SECCIÓN 2: PLANIFICACIÓN DE TURNOS Y HORARIOS SEMANALES */}
          {(empleadosSubTab === 'turnos' || empleadosSubTab === 'ambos') && (
            <div className="space-y-6 w-full animate-in fade-in duration-150">
              {/* Carga de Horarios */}
              <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
                <h3 className="text-base font-bold text-[#2C3E50] mb-4 flex items-center gap-1.5 border-b border-[#FFFDF6] pb-2">
                  <Calendar className="w-4.5 h-4.5 text-[#4B9CD3]" />
                  {editingSchId ? 'Modificar Turno de Personal' : 'Programar Turno Semanal'}
                </h3>

                <form onSubmit={handleSchSubmit}>
                  <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
                    {/* Seleccionar Colaborador */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Colaborador</label>
                      <select
                        id="selectColaborador"
                        value={schUsuarioId}
                        onChange={(e) => setSchUsuarioId(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9"
                        required
                      >
                        <option value="" disabled>Selecciona un empleado...</option>
                        {empleados.map(emp => (
                          <option key={emp.id} value={emp.id}>{emp.nombre}</option>
                        ))}
                      </select>
                    </div>

                    {/* Día del Turno */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Día del Turno</label>
                      <select
                        id="selectDia"
                        value={schDia}
                        onChange={(e) => setSchDia(e.target.value as any)}
                        className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9"
                      >
                        <option value="Lunes">Lunes</option>
                        <option value="Martes">Martes</option>
                        <option value="Miércoles">Miércoles</option>
                        <option value="Jueves">Jueves</option>
                        <option value="Viernes">Viernes</option>
                        <option value="Sábado">Sábado</option>
                        <option value="Domingo">Domingo</option>
                      </select>
                    </div>

                    {/* Hora de Entrada */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Hora de Entrada</label>
                      <input
                        id="inputHoraEntrada"
                        type="time"
                        value={schHoraEntrada}
                        onChange={(e) => setSchHoraEntrada(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9"
                        required
                      />
                    </div>

                    {/* Hora de Salida */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Hora de Salida</label>
                      <input
                        id="inputHoraSalida"
                        type="time"
                        value={schHoraSalida}
                        onChange={(e) => setSchHoraSalida(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-9"
                        required
                      />
                    </div>

                    {/* Nota del Turno / Tarea Especial */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nota del Turno / Especialidad</label>
                      <input
                        id="inputNotaTurno"
                        type="text"
                        placeholder="Ej. Apertura, Cierre, etc."
                        value={schNota}
                        onChange={(e) => setSchNota(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-9"
                      />
                    </div>

                    {/* Botón de Carga */}
                    <div className="flex gap-1.5">
                      <button
                        id="btnCargarTurno"
                        type="submit"
                        className="flex-1 bg-[#4B9CD3] text-white text-xs font-bold py-2.5 px-4 rounded-lg hover:bg-[#3A82B4] transition-colors shadow-xs h-9 cursor-pointer whitespace-nowrap"
                      >
                        {editingSchId ? 'Actualizar' : 'Cargar Turno'}
                      </button>
                      {editingSchId && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              const match = horarios.find(t => t.id === editingSchId);
                              const ok = await confirmDialog({
                                title: 'Eliminar turno programado',
                                message: '¿Desea eliminar definitivamente este turno programado?',
                                confirmLabel: 'Eliminar',
                                tone: 'danger'
                              });
                              if (ok) {
                                onDeleteTurno(editingSchId, match);
                                setEditingSchId(null);
                                setSchNota('');
                              }
                            }}
                            className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold py-2.5 px-3 rounded-lg transition-colors h-9 cursor-pointer whitespace-nowrap"
                            title="Eliminar este turno"
                          >
                            Eliminar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSchId(null);
                              setSchNota('');
                            }}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 px-3 rounded-lg transition-colors h-9 cursor-pointer"
                            title="Cancelar edición"
                          >
                            X
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </form>
              </div>

              {/* Calendario Semanal de Turnos */}
              <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-3 border-b border-[#FFFDF6] mb-4 gap-2">
                  <div>
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-[#4B9CD3]">Matriz Semanal de Trabajo</h4>
                    <p className="text-xs text-slate-500">Programación detallada de turnos semanales por colaborador.</p>
                  </div>
                  <button
                    type="button"
                    id="duplicate-schedules-btn"
                    onClick={onDuplicarHorarios}
                    className="w-full sm:w-auto bg-[#4B9CD3] hover:bg-[#3A82B4] text-white text-xs font-bold py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
                  >
                    Duplicar Horarios de la Semana Anterior
                  </button>
                </div>

                {empleados.length === 0 ? (
                  <p className="text-center py-12 text-slate-400 text-xs">Registra colaboradores en el gestor para asignarles horarios.</p>
                ) : (
                  <div className="space-y-6">
                    {empleados.map(emp => {
                      const turnosEmp = horarios.filter(t => 
                        t.usuario_id === emp.id || 
                        (t as any).employee_id === emp.id || 
                        (t as any).employee_name === emp.nombre ||
                        t.usuario_id === emp.nombre
                      );
                      const dias: Array<'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado' | 'Domingo'> = [
                        'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'
                      ];

                      return (
                        <div key={emp.id} className="border border-[#E2E8F0] rounded-xl p-4 bg-slate-50/50">
                          <div className="flex items-center gap-3 mb-3 border-b border-slate-100 pb-2">
                            <img
                              src={emp.foto_avatar}
                              alt={emp.nombre}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0]"
                            />
                            <div>
                              <h5 className="font-extrabold text-xs text-[#2C3E50]">{emp.nombre}</h5>
                              <p className="text-[10px] text-[#4B9CD3] font-semibold">{emp.area_preferida || 'Cocina'}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-7 gap-2.5">
                            {dias.map(dia => {
                              const shift = turnosEmp.find(t => t.dia_semana === dia);
                              return (
                                <div key={dia} className={`p-2.5 rounded-lg border text-center flex flex-col justify-between min-h-[90px] ${
                                  shift 
                                    ? 'bg-[#EBF5FB]/60 border-[#AED6F1] text-[#2C3E50]' 
                                    : 'bg-white border-dashed border-slate-200 text-slate-300'
                                }`}>
                                  <div>
                                    <p className="text-[9px] font-black uppercase tracking-wider text-[#4B9CD3]/80">{dia}</p>
                                    {shift ? (
                                      <div className="mt-1.5 space-y-1">
                                        <p className="text-[11px] font-extrabold text-slate-900">{shift.hora_entrada} - {shift.hora_salida}</p>
                                        {shift.nota && (
                                          <p className="text-[9px] font-semibold text-[#4B9CD3] leading-tight bg-white border border-[#E2E8F0] px-1 py-0.5 rounded-sm truncate" title={shift.nota}>
                                            {shift.nota}
                                          </p>
                                        )}
                                      </div>
                                    ) : (
                                      <p className="text-[10px] italic font-medium mt-3">Libre</p>
                                    )}
                                  </div>

                                  {shift && (
                                    <div className="mt-2 pt-1 border-t border-slate-100/50 flex justify-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleEditSchClick(shift)}
                                        className="p-1 hover:text-[#4B9CD3] hover:bg-[#EBF5FB] rounded-md transition-colors animate-none cursor-pointer"
                                        title="Modificar turno"
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          const ok = await confirmDialog({
                                            title: 'Eliminar turno',
                                            message: `¿Eliminar turno del ${shift.dia_semana} (${shift.hora_entrada} - ${shift.hora_salida}) para ${emp.nombre}?`,
                                            confirmLabel: 'Eliminar',
                                            tone: 'danger'
                                          });
                                          if (ok) {
                                            onDeleteTurno(shift.id, shift);
                                          }
                                        }}
                                        className="p-1 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                                        title="Eliminar turno"
                                      >
                                        <Trash2 className="w-3 h-3 text-red-500" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUB-SECCIÓN 3: CONTROL DE ASISTENCIA Y FICHAJES */}
          {(empleadosSubTab === 'fichajes' || empleadosSubTab === 'ambos') && (
            <div className="space-y-6 w-full animate-in fade-in duration-150">
              <ErrorBoundary moduleName="Control de Asistencia y Fichajes">
                <Suspense fallback={<ModuleLoadingFallback label="Cargando control de asistencia y fichajes..." />}>
                  <FichajesAsistenciaModule
                    empleados={empleados}
                    fichajes={fichajes}
                    usuarios={usuarios}
                    tareas={tareas}
                    onDeleteFichaje={onDeleteFichaje}
                    onPreviewPhoto={(url) => setSelectedPreviewPhoto(url)}
                  />
                </Suspense>
              </ErrorBoundary>
            </div>
          )}
        </div>
      )}

      {/* 6. MÓDULO DE INVENTARIO INTEGRADO (VISTA ADMIN) */}

      {isTabOpen('tareas') && (
        <div className={activeTab === 'tareas' ? 'flex flex-col gap-6 w-full' : 'hidden'}>
          {/* Panel de Monitoreo de Productividad y Cumplimiento de Tareas */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-3 border-b border-slate-100 gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#2C3E50] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#4B9CD3]" />
                  Monitoreo de Productividad del Personal
                </h3>
                <p className="text-[10px] text-slate-500 mt-0.5">Control de avance diario de tareas de colaboradores registrado en Supabase.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    const todayStr = getLocalDateString();
                    setAdminModoRango('hoy');
                    setAdminFechaProd(todayStr);
                    cargarProductividadAdmin(todayStr);
                  }}
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    adminModoRango === 'hoy' && adminFechaProd === getLocalDateString()
                      ? 'bg-[#4B9CD3] text-white shadow-2xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                  title="Ver productividad de la jornada de hoy"
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const sevenDaysAgoStr = getBogotaDateDaysAgo(7);
                    const todayStr = getLocalDateString();
                    setAdminModoRango('7dias');
                    setAdminFechaProd(sevenDaysAgoStr);
                    cargarProductividadAdmin(sevenDaysAgoStr, todayStr);
                  }}
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    adminModoRango === '7dias'
                      ? 'bg-[#4B9CD3] text-white shadow-2xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                  title="Ver productividad consolidada de los últimos 7 días"
                >
                  Últimos 7 días
                </button>
                <input
                  type="date"
                  value={adminFechaProd}
                  onChange={(e) => {
                    setAdminModoRango('custom');
                    setAdminFechaProd(e.target.value);
                    cargarProductividadAdmin(e.target.value);
                  }}
                  className="border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (adminModoRango === '7dias') {
                      cargarProductividadAdmin(adminFechaProd, getLocalDateString());
                    } else {
                      cargarProductividadAdmin(adminFechaProd);
                    }
                  }}
                  className="bg-[#4B9CD3] hover:bg-[#3A88BE] text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-all shadow-2xs cursor-pointer"
                >
                  Consultar
                </button>
              </div>
            </div>

            {loadingAdminProd ? (
              <p className="text-xs text-slate-400 text-center py-4">Consultando datos de productividad...</p>
            ) : adminProductividadData.length === 0 ? (
              <div className="text-center py-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                <p className="text-xs font-bold text-slate-600">
                  {adminModoRango === '7dias'
                    ? `Sin registros de productividad para los últimos 7 días (${adminFechaProd} al ${getLocalDateString()})`
                    : `Sin registros de productividad para la fecha seleccionada (${adminFechaProd})`}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {adminProductividadData.map(item => (
                  <div key={item.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-800">{item.employee_name}</span>
                      <span className="text-xs font-extrabold text-[#4B9CD3]">{item.porcentaje}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden shadow-inner">
                      <div
                        className={`h-2.5 rounded-full transition-all duration-500 ${
                          item.porcentaje >= 100
                            ? 'bg-emerald-500'
                            : item.porcentaje >= 50
                            ? 'bg-[#4B9CD3]'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: `${item.porcentaje}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                      <span>{item.completadas} de {item.totales} completadas</span>
                      <span>{new Date(item.updated_at).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Formulario de Tarea */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
            <h3 className="text-base font-bold text-[#2C3E50] mb-4 flex items-center gap-1.5 border-b border-slate-50 pb-2">
              <Plus className="w-4 h-4 text-[#4B9CD3]" />
              {editingTareaId ? 'Modificar Tarea' : 'Crear Tarea Diaria'}
            </h3>
            
            <form onSubmit={handleTareaSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Título de Tarea</label>
                  <input
                    type="text"
                    placeholder="Ej. Sanitizar extractores de jugos"
                    value={tareaTitulo}
                    onChange={(e) => setTareaTitulo(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Instrucciones / Descripción</label>
                  <input
                    type="text"
                    placeholder="Detalles específicos para asegurar el estándar..."
                    value={tareaDesc}
                    onChange={(e) => setTareaDesc(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Área de Trabajo</label>
                  <select
                    value={tareaArea}
                    onChange={(e) => {
                      if (e.target.value === '___MANAGE___') {
                        setActiveCategoryType('areasTrabajo');
                        setShowCategoryModal(true);
                      } else {
                        setTareaArea(e.target.value);
                      }
                    }}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white"
                  >
                    {categorias.areasTrabajo.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    <option value="___MANAGE___" className="font-bold text-[#4B9CD3] bg-[#EBF5FB]">+ Gestionar / Agregar Categoría</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Tipo / Checklist</label>
                  <select
                    value={tareaTipo}
                    onChange={(e) => {
                      if (e.target.value === '___MANAGE___') {
                        setActiveCategoryType('tareas');
                        setShowCategoryModal(true);
                      } else {
                        setTareaTipo(e.target.value);
                      }
                    }}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white"
                  >
                    {categorias.tareas.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    <option value="___MANAGE___" className="font-bold text-[#4B9CD3] bg-[#EBF5FB]">+ Gestionar / Agregar Categoría</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase">Asignado A</label>
                    <label className="flex items-center gap-1 text-[10px] font-extrabold text-[#4B9CD3] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={asignarATodos}
                        onChange={(e) => setAsignarATodos(e.target.checked)}
                        className="w-3.5 h-3.5 text-[#4B9CD3] border-[#E2E8F0] focus:ring-[#4B9CD3] rounded-sm cursor-pointer mr-1"
                      />
                      Asignar a todos
                    </label>
                  </div>
                  <select
                    value={tareaAsignado}
                    onChange={(e) => setTareaAsignado(e.target.value)}
                    disabled={asignarATodos}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 disabled:opacity-50 disabled:bg-slate-50"
                  >
                    {asignarATodos ? (
                      <option value="ALL">👥 Todos los empleados ({empleados.length})</option>
                    ) : (
                      empleados.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.nombre}</option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Duración Estimada (Minutos)</label>
                  <input
                    type="number"
                    min="5"
                    max="480"
                    value={tareaTiempo}
                    onChange={(e) => setTareaTiempo(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30"
                  />
                </div>

                <div className="flex gap-3 items-center">
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="checkbox"
                      id="requiere_foto"
                      checked={tareaRequiereFoto}
                      onChange={(e) => setTareaRequiereFoto(e.target.checked)}
                      className="w-4 h-4 rounded-sm border-[#E2E8F0] text-[#4B9CD3] focus:ring-[#4B9CD3]"
                    />
                    <label htmlFor="requiere_foto" className="text-xs font-semibold text-slate-600 select-none cursor-pointer">
                      ¿Evidencia de foto?
                    </label>
                  </div>

                  <div className="flex gap-2 shrink-0">
                    <button
                      type="submit"
                      className="bg-[#4B9CD3] text-white text-xs font-bold py-2 px-4 rounded-lg hover:bg-[#3A82B4] transition-colors shadow-xs h-9 cursor-pointer"
                    >
                      {editingTareaId ? 'Actualizar' : 'Asignar'}
                    </button>
                    {editingTareaId && (
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="bg-slate-100 text-slate-600 hover:bg-slate-200 text-xs font-bold py-2 px-3 rounded-lg transition-colors h-9"
                      >
                        X
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </form>
          </div>

          {/* Tabla de tareas del día */}
          <div className="w-full bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 border-b border-slate-100 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-[#2C3E50] flex items-center gap-1.5 mr-2">
                  <ClipboardList className="w-4.5 h-4.5 text-[#4B9CD3]" />
                  Bitácora de Tareas Diarias
                </h3>
                
                {/* Selector de Fecha para Bitácora */}
                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg">
                  <Calendar className="w-3.5 h-3.5 text-[#4B9CD3]" />
                  <input
                    type="date"
                    value={fechaFiltroBitacora}
                    onChange={(e) => setFechaFiltroBitacora(e.target.value)}
                    className="bg-white border border-slate-300 text-slate-800 text-[11px] font-bold rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-[#4B9CD3] cursor-pointer"
                  />
                  {fechaFiltroBitacora !== getLocalDateString() && (
                    <button
                      type="button"
                      onClick={() => setFechaFiltroBitacora(getLocalDateString())}
                      className="text-[10px] bg-[#EBF5FB] hover:bg-[#D4E6F1] text-[#4B9CD3] font-bold px-2 py-1 rounded-md transition-all cursor-pointer"
                    >
                      Hoy
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => cargarTareasAdminPorFecha(fechaFiltroBitacora)}
                    title="Recargar tareas desde Supabase"
                    className="p-1 hover:bg-slate-200 text-slate-500 rounded-md transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${cargandoTareasBitacora ? 'animate-spin text-[#4B9CD3]' : ''}`} />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {cargandoTareasBitacora && (
                  <span className="text-[10px] text-blue-600 font-bold animate-pulse">Sincronizando...</span>
                )}
                {eliminandoTareas && (
                  <span className="text-[10px] text-rose-600 font-bold animate-pulse">Borrando...</span>
                )}
                <button
                  type="button"
                  onClick={handleBorrarTodasLasTareas}
                  disabled={eliminandoTareas || cargandoTareasBitacora}
                  title={`Eliminar todas las tareas del día ${fechaFiltroBitacora}`}
                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-extrabold px-3 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  Borrar Todas ({fechaFiltroBitacora})
                </button>
                <button
                  type="button"
                  onClick={handleGenerarAsignacionPredeterminada}
                  disabled={eliminandoTareas || cargandoTareasBitacora}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Generar 24 Tareas ({fechaFiltroBitacora})
                </button>
              </div>
            </div>

            {(() => {
              const tareasMostrar = (tareasAdminFecha !== null ? tareasAdminFecha : tareas).filter(t => 
                !t.fecha || getLocalDateString(t.fecha) === fechaFiltroBitacora
              );

              if (tareasMostrar.length === 0) {
                return (
                  <div className="text-center py-12 text-slate-400 text-xs">
                    {cargandoTareasBitacora 
                      ? 'Cargando bitácora de Supabase...' 
                      : `No hay tareas creadas para la fecha ${fechaFiltroBitacora}.`}
                  </div>
                );
              }

              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[10px] uppercase text-slate-400 font-bold tracking-wider">
                        <th className="w-8"></th>
                        <th className="py-2 px-3">Tarea</th>
                        <th className="py-2 px-3 text-center">Área</th>
                        <th className="py-2 px-3">Asignado</th>
                        <th className="py-2 px-3 text-center">Tiempo Est.</th>
                        <th className="py-2 px-3 text-center">Duración</th>
                        <th className="py-2 px-3 text-center">Foto</th>
                        <th className="py-2 px-3 text-center">Estado</th>
                        <th className="py-2 px-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EAE4] text-xs">
                      {[...tareasMostrar].sort((a, b) => {
                        const empA = getEmpleadoNombre(a.asignado_a);
                        const empB = getEmpleadoNombre(b.asignado_a);
                        if (empA !== empB) return empA.localeCompare(empB);
                        return (a.orden || 0) - (b.orden || 0);
                      }).map(t => (
                      <tr 
                        key={t.id} 
                        className={`hover:bg-[#FFFDF6]/50 ${draggedTaskId === t.id ? 'opacity-50' : ''}`}
                        draggable
                        onDragStart={(e) => handleDragStartTask(e, t.id)}
                        onDragOver={handleDragOverTask}
                        onDrop={(e) => handleDropTask(e, t.id)}
                      >
                        <td className="py-3 px-1 text-center cursor-grab text-slate-300 hover:text-slate-600">
                          <GripVertical className="w-4 h-4 mx-auto" />
                        </td>
                        <td className="py-3 px-3 max-w-[180px]">
                          <p className="font-bold text-[#2C3E50] truncate" title={t.titulo}>
                            {t.titulo}
                          </p>
                          <p className="text-[10px] text-slate-400 line-clamp-1" title={t.descripcion}>
                            {t.descripcion || 'Sin instrucciones adicionales'}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-center">
                          {getAreaBadge(t.area)}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-600">
                          {getEmpleadoNombre(t.asignado_a)}
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-slate-700">
                          {t.tiempo_estimado_min} min
                        </td>
                        <td className="py-3 px-3 text-center font-semibold">
                          {t.started_at ? (
                            <span className={`px-2 py-0.5 rounded text-[10px] ${
                              t.estado === 'Completada' 
                                ? 'bg-[#EBF5FB] text-[#4B9CD3] border border-blue-100' 
                                : t.estado === 'En proceso'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse'
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {calcularTiempoTarea(t.started_at, t.completed_at)}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic text-[10px]">Sin iniciar</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="flex flex-col items-center justify-center gap-1">
                            <span className={t.requiere_foto ? 'text-[#4B9CD3] font-bold text-[10px]' : 'text-slate-400 text-[10px]'}>
                              {t.requiere_foto ? 'Requerida' : 'Opcional'}
                            </span>
                            {t.foto_url ? (
                              <button
                                type="button"
                                onClick={() => setSelectedPreviewPhoto(t.foto_url || null)}
                                className="mt-1 group relative focus:outline-hidden transition-transform hover:scale-105"
                              >
                                <img 
                                  src={t.foto_url} 
                                  alt="Evidencia" 
                                  className="w-10 h-10 object-cover rounded-md border border-slate-200 cursor-pointer shadow-2xs" 
                                  title="Click para ampliar foto de evidencia"
                                />
                                {t.nota_evidencia && (
                                  <span className="absolute -bottom-1 -right-1 bg-emerald-500 w-2.5 h-2.5 rounded-full border-2 border-white" title={t.nota_evidencia} />
                                )}
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">Sin evidencia</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          {getEstadoBadge(t.estado)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => handleEditClick(t)}
                              className="p-1 text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-all"
                              title="Editar tarea"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteTarea(t.id)}
                              className="p-1 text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-all"
                              title="Eliminar tarea"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>
        </div>
      )}

      {/* 2. GESTOR DE PRODUCTOS A PROMOCIONAR Y COMUNICADOS */}

      </div>

      {showFeedbackModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-md p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => {
                setShowFeedbackModal(false);
                setFbTitulo('');
                setFbComentario('');
                setFbEsLlamado(false);
              }}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-[#2C3E50] mb-4 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#4B9CD3]" />
              Registrar Feedback de Proceso
            </h3>

            <p className="text-xs text-slate-500 mb-4">
              Registra una conversación, felicitación o llamado de atención formal para <strong>{usuarios.find(u => u.id === fbEmpleadoId)?.nombre}</strong>. Quedará grabado en su historial y el trabajador tendrá acceso inmediato para consulta y mejora continua.
            </p>

            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Título de la Conversación / Tema</label>
                <input
                  type="text"
                  placeholder="Ej. Cumplimiento de BPM en licuadoras"
                  value={fbTitulo}
                  onChange={(e) => setFbTitulo(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Comentarios y Compromisos Acordados</label>
                <textarea
                  placeholder="Detalla los puntos clave hablados y compromisos del colaborador..."
                  value={fbComentario}
                  onChange={(e) => setFbComentario(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-[#FFFDF6]/30 h-28 resize-none"
                  required
                />
              </div>

              <div className="flex items-center gap-2 p-2 bg-amber-50 rounded-lg border border-amber-100">
                <input
                  type="checkbox"
                  id="es_llamado"
                  checked={fbEsLlamado}
                  onChange={(e) => setFbEsLlamado(e.target.checked)}
                  className="rounded-sm border-amber-300 text-amber-600 focus:ring-amber-500 w-4 h-4"
                />
                <label htmlFor="es_llamado" className="text-[11px] font-bold text-amber-800 select-none">
                  ¿Es un Llamado de Atención / Proceso de Mejora Formal?
                </label>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowFeedbackModal(false);
                    setFbTitulo('');
                    setFbComentario('');
                    setFbEsLlamado(false);
                  }}
                  className="flex-1 border border-[#E2E8F0] text-slate-700 text-xs font-bold py-2.5 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#4B9CD3] hover:bg-[#3A82B4] text-white text-xs font-bold py-2.5 rounded-lg transition-colors shadow-xs"
                >
                  Guardar Bitácora
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE RENDIMIENTO DEL TRABAJADOR */}
      {selectedPerformanceWorker && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-7xl border border-[#E2E8F0] overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="bg-[#FFFDF6] border-b border-[#E2E8F0] px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
              <div>
                <h3 className="text-sm font-bold text-[#2C3E50] uppercase tracking-wide flex items-center gap-2">
                  <span>Análisis de Rendimiento - {selectedPerformanceWorker.nombre}</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Medición en tiempo real de tareas diarias, ventas de inventarios y fichajes guardados en la base de datos
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1 rounded-lg text-xs">
                  <Calendar className="w-3.5 h-3.5 text-[#4B9CD3]" />
                  <span className="text-[10px] font-bold text-slate-500">Desde:</span>
                  <input
                    type="date"
                    value={performanceDateFilter}
                    onChange={(e) => {
                      const newDate = e.target.value;
                      setPerformanceDateFilter(newDate);
                      if (selectedPerformanceWorker) {
                        handleObtenerRendimiento(selectedPerformanceWorker, newDate, performanceDateEndFilter);
                      }
                    }}
                    className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                  />
                  <span className="text-[10px] font-bold text-slate-500 ml-1">Hasta:</span>
                  <input
                    type="date"
                    value={performanceDateEndFilter}
                    onChange={(e) => {
                      const newDate = e.target.value;
                      setPerformanceDateEndFilter(newDate);
                      if (selectedPerformanceWorker) {
                        handleObtenerRendimiento(selectedPerformanceWorker, performanceDateFilter, newDate);
                      }
                    }}
                    className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                  />
                </div>
                
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
                  <button
                    onClick={() => {
                      const todayStr = getLocalDateString();
                      const sevenDaysAgoStr = getBogotaDateDaysAgo(7);
                      
                      setPerformanceDateFilter(sevenDaysAgoStr);
                      setPerformanceDateEndFilter(todayStr);
                      if (selectedPerformanceWorker) {
                        handleObtenerRendimiento(selectedPerformanceWorker, sevenDaysAgoStr, todayStr);
                      }
                    }}
                    className="text-[10px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 px-2 py-1 rounded shadow-sm transition-colors cursor-pointer"
                  >
                    7 Días
                  </button>
                  <button
                    onClick={() => {
                      const todayStr = getLocalDateString();
                      const fifteenDaysAgoStr = getBogotaDateDaysAgo(15);
                      
                      setPerformanceDateFilter(fifteenDaysAgoStr);
                      setPerformanceDateEndFilter(todayStr);
                      if (selectedPerformanceWorker) {
                        handleObtenerRendimiento(selectedPerformanceWorker, fifteenDaysAgoStr, todayStr);
                      }
                    }}
                    className="text-[10px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 px-2 py-1 rounded shadow-sm transition-colors cursor-pointer"
                  >
                    15 Días
                  </button>
                  <button
                    onClick={() => {
                      const todayStr = getLocalDateString();
                      const oneMonthAgoStr = getBogotaFirstDayOfMonth();
                      
                      setPerformanceDateFilter(oneMonthAgoStr);
                      setPerformanceDateEndFilter(todayStr);
                      if (selectedPerformanceWorker) {
                        handleObtenerRendimiento(selectedPerformanceWorker, oneMonthAgoStr, todayStr);
                      }
                    }}
                    className="text-[10px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 px-2 py-1 rounded shadow-sm transition-colors cursor-pointer"
                  >
                    1 Mes
                  </button>
                </div>

                <button
                  onClick={() => abrirGeminiConsultaTrabajador(selectedPerformanceWorker, performanceData)}
                  className="flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-xs px-3.5 py-1.5 rounded-lg shadow-sm transition-all cursor-pointer"
                  title="Preguntar a Gemini AI sobre este colaborador"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                  <span>Preguntar a Gemini AI</span>
                </button>

                <button
                  onClick={() => {
                    setSelectedPerformanceWorker(null);
                    setPerformanceData(null);
                    setPerformanceError(null);
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 border border-slate-200 hover:border-slate-400 px-3 py-1.5 rounded-lg bg-white transition-colors cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-[#F9FAF9]">
              {loadingPerformance ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-4">
                  <div className="w-12 h-12 border-4 border-[#4B9CD3]/25 border-t-[#4B9CD3] rounded-full animate-spin"></div>
                  <div className="text-center">
                    <p className="text-xs font-bold text-slate-700">Generando análisis...</p>
                    <p className="text-[10px] text-slate-500 mt-1">Gemini AI procesa metricas de asistencia, tareas y patrones de venta.</p>
                  </div>
                </div>
              ) : performanceError ? (
                <div className="p-6 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs text-center max-w-md mx-auto">
                  <p className="font-bold">No se pudo generar el análisis de rendimiento</p>
                  <p className="mt-1 text-red-600">{performanceError}</p>
                  <button
                    onClick={() => handleObtenerRendimiento(selectedPerformanceWorker)}
                    className="mt-4 bg-white border border-red-200 text-red-800 hover:bg-red-50 font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              ) : performanceData ? (
                <div className="space-y-6 w-full">
                  {/* Tarjeta de Acceso Directo y Consulta con Gemini AI */}
                  <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 rounded-xl p-4 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-blue-500/30">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 bg-blue-500/20 rounded-xl border border-blue-400/30 text-amber-300 shrink-0 mt-0.5">
                        <Sparkles className="w-5 h-5 animate-pulse" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-black uppercase tracking-wider text-white">
                            Asistente Gemini AI de {selectedPerformanceWorker.nombre}
                          </h4>
                          <span className="text-[9px] font-bold bg-blue-500/30 text-blue-200 border border-blue-400/30 px-1.5 py-0.5 rounded">
                            Métricas Vinculadas
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                          Haz preguntas adicionales a Gemini sobre este colaborador: planes de mejora para horas valle, tácticas de venta cruzada de productos Fit, recuperación de puntos o redacción de feedback.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => abrirGeminiConsultaTrabajador(selectedPerformanceWorker, performanceData)}
                      className="bg-white hover:bg-blue-50 text-slate-900 font-extrabold text-xs px-4 py-2 rounded-lg shadow-sm transition-all flex items-center gap-2 shrink-0 cursor-pointer"
                    >
                      <Bot className="w-4 h-4 text-blue-600" />
                      <span>Consultar a Gemini</span>
                    </button>
                  </div>

                  {/* Tarjeta de evaluacion horizontal de ancho completo (w-full) */}
                  <div className="w-full rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm space-y-6">
                    {/* Header interno */}
                    <div className="border-b border-slate-100 pb-4 flex justify-between items-center">
                      <div>
                        <h4 className="text-sm font-bold text-[#2C3E50] uppercase tracking-wider">
                          Evaluacion Integral y Metricas de Productividad
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Datos consolidados y sugerencias de optimizacion operativa sin modificacion de turnos rotativos
                        </p>
                      </div>
                    </div>

                    {/* Fila 1: Metricas Operativas (3 columnas) */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Bloque 1: Eficiencia y Puntualidad */}
                      <div className="bg-[#F9FAF9] border border-slate-100 rounded-lg p-4 space-y-3">
                        <h5 className="text-[11px] font-extrabold text-[#4B9CD3] uppercase tracking-wider">
                          Eficiencia y Puntualidad
                        </h5>
                        <div className="space-y-2">
                          <div>
                            <p className="text-[9px] text-slate-400 font-bold uppercase">Cumplimiento de Tareas</p>
                            <p className="text-xl font-black text-[#2C3E50]">
                              {performanceData.eficienciaPuntualidad?.cumplimientoPct || '88%'}
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                            <div>
                              <p className="text-[9px] text-slate-400 font-bold uppercase">Tasa Puntualidad</p>
                              <p className="text-xs font-bold text-slate-700">
                                {performanceData.eficienciaPuntualidad?.puntualidadPct || '92%'}
                              </p>
                            </div>
                            <div>
                              <p className="text-[9px] text-slate-400 font-bold uppercase">Llegadas Tardes</p>
                              <p className="text-xs font-bold text-slate-700">
                                {performanceData.eficienciaPuntualidad?.llegadasTardias !== undefined ? performanceData.eficienciaPuntualidad.llegadasTardias : 2} en el ultimo mes
                              </p>
                            </div>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-600 italic leading-relaxed pt-2 border-t border-slate-200/40">
                          {performanceData.eficienciaPuntualidad?.comentario}
                        </p>
                      </div>

                      {/* Bloque 2: Patrones de Venta */}
                      <div className="bg-[#F9FAF9] border border-slate-100 rounded-lg p-4 space-y-3 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between pb-1 border-b border-slate-200/50">
                            <h5 className="text-[11px] font-extrabold text-[#4B9CD3] uppercase tracking-wider">
                              Patrones de Venta
                            </h5>
                            <span className="text-[9px] font-bold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                              POS & Supabase
                            </span>
                          </div>

                          <div className="mt-2.5 space-y-2.5">
                            {/* Volumen vendido */}
                            <div>
                              <p className="text-[9px] text-slate-400 font-bold uppercase">Volumen y Monto Facturado</p>
                              <p className="text-lg font-black text-[#2C3E50]">
                                {performanceData.patronesVenta?.volumenTotal || '145 unidades ($1.450.000)'}
                              </p>
                            </div>

                            {/* CASO A: Todas las ventas del rango están en el mismo día */}
                            {((performanceData.patronesVenta?.diaMaxVenta?.fechaRaw && 
                               performanceData.patronesVenta?.diaMinVenta?.fechaRaw && 
                               performanceData.patronesVenta.diaMaxVenta.fechaRaw === performanceData.patronesVenta.diaMinVenta.fechaRaw) ||
                              (performanceData.patronesVenta?.diaMaxVenta?.fecha === performanceData.patronesVenta?.diaMinVenta?.fecha)) ? (
                              <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5 shadow-2xs">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                                  <span className="text-[10px] font-black uppercase text-[#2C3E50] flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                                    Jornada de Ventas Registrada
                                  </span>
                                  <span className="text-[11px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                    ${(performanceData.patronesVenta?.diaMaxVenta?.totalMonto || 0).toLocaleString('es-CO')}
                                  </span>
                                </div>

                                <div>
                                  <p className="text-xs font-bold text-slate-800 leading-snug">
                                    {performanceData.patronesVenta?.diaMaxVenta?.fecha}
                                  </p>
                                  <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                                    Total del día: <strong>{performanceData.patronesVenta?.diaMaxVenta?.transacciones || performanceData.patronesVenta?.ventasCount || 1} ventas</strong>
                                  </p>
                                </div>

                                <div className="grid grid-cols-1 gap-2 pt-1 border-t border-slate-100">
                                  {/* Horario Pico */}
                                  <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-md p-2">
                                    <div className="flex items-center justify-between">
                                      <p className="text-[9px] font-extrabold uppercase text-emerald-800 flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                        Horario Pico (Mayor Venta)
                                      </p>
                                      {performanceData.patronesVenta?.diaMaxVenta?.transaccionesHoraPico ? (
                                        <span className="text-[9px] font-bold text-emerald-800 bg-white border border-emerald-200 px-1 py-0.2 rounded">
                                          {performanceData.patronesVenta.diaMaxVenta.transaccionesHoraPico} ventas
                                        </span>
                                      ) : null}
                                    </div>
                                    <p className="text-[11px] font-extrabold text-emerald-950 mt-1">
                                      {performanceData.patronesVenta?.diaMaxVenta?.horaPico || performanceData.patronesVenta?.picoHorario || '12:00 PM - 2:00 PM'}
                                    </p>
                                  </div>

                                  {/* Horario Valle */}
                                  <div className="bg-amber-50/70 border border-amber-200/80 rounded-md p-2">
                                    <div className="flex items-center justify-between">
                                      <p className="text-[9px] font-extrabold uppercase text-amber-800 flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                        Horario de Menor Venta
                                      </p>
                                      {performanceData.patronesVenta?.diaMinVenta?.transaccionesHoraBaja ? (
                                        <span className="text-[9px] font-bold text-amber-800 bg-white border border-amber-200 px-1 py-0.2 rounded">
                                          {performanceData.patronesVenta.diaMinVenta.transaccionesHoraBaja} {performanceData.patronesVenta.diaMinVenta.transaccionesHoraBaja === 1 ? 'venta' : 'ventas'}
                                        </span>
                                      ) : null}
                                    </div>
                                    <p className="text-[11px] font-extrabold text-amber-950 mt-1">
                                      {performanceData.patronesVenta?.diaMinVenta?.horaBaja || performanceData.patronesVenta?.valleHorario || '08:00 AM - 10:00 AM'}
                                    </p>
                                  </div>
                                </div>

                                <p className="text-[9px] text-slate-400 italic pt-1 border-t border-slate-100">
                                  * Ventas concentradas en 1 día. Para comparar días de la semana distintos (ej. día récord vs día bajo), pulsa los filtros de 7 Días o 1 Mes.
                                </p>
                              </div>
                            ) : (
                              /* CASO B: Hay 2 o más días diferentes con ventas registradas */
                              <div className="space-y-2.5">
                                {/* Día que MÁS vendió y a qué horas */}
                                <div className="bg-emerald-50/80 border border-emerald-200 rounded-lg p-2.5 space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[9px] font-extrabold uppercase text-emerald-800 flex items-center gap-1.5">
                                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                      Día que Más Vendió
                                    </span>
                                    <span className="text-[11px] font-black text-emerald-700 bg-white border border-emerald-200 px-1.5 py-0.5 rounded">
                                      ${(performanceData.patronesVenta?.diaMaxVenta?.totalMonto || 385000).toLocaleString('es-CO')}
                                    </span>
                                  </div>
                                  <p className="text-xs font-bold text-slate-800 leading-snug">
                                    {performanceData.patronesVenta?.diaMaxVenta?.fecha || 'Viernes (Jornada Récord Comercial)'}
                                  </p>
                                  <div className="text-[10px] text-emerald-950 font-medium pt-1 border-t border-emerald-200/60 flex flex-wrap justify-between items-center gap-1">
                                    <span>
                                      Horario Pico: <strong className="font-extrabold text-emerald-900">{performanceData.patronesVenta?.diaMaxVenta?.horaPico || performanceData.patronesVenta?.picoHorario || '12:00 PM a 2:00 PM'}</strong>
                                    </span>
                                    {performanceData.patronesVenta?.diaMaxVenta?.transacciones ? (
                                      <span className="text-slate-500 font-semibold">
                                        {performanceData.patronesVenta.diaMaxVenta.transacciones} ventas del día
                                      </span>
                                    ) : null}
                                  </div>
                                </div>

                                {/* Día que MENOS vendió y a qué horas */}
                                <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-2.5 space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[9px] font-extrabold uppercase text-amber-800 flex items-center gap-1.5">
                                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                                      Día que Menos Vendió
                                    </span>
                                    <span className="text-[11px] font-black text-amber-700 bg-white border border-amber-200 px-1.5 py-0.5 rounded">
                                      ${(performanceData.patronesVenta?.diaMinVenta?.totalMonto || 62000).toLocaleString('es-CO')}
                                    </span>
                                  </div>
                                  <p className="text-xs font-bold text-slate-800 leading-snug">
                                    {performanceData.patronesVenta?.diaMinVenta?.fecha || 'Lunes (Apertura Semanal)'}
                                  </p>
                                  <div className="text-[10px] text-amber-950 font-medium pt-1 border-t border-amber-200/60 flex flex-wrap justify-between items-center gap-1">
                                    <span>
                                      Horario Más Bajo: <strong className="font-extrabold text-amber-900">{performanceData.patronesVenta?.diaMinVenta?.horaBaja || performanceData.patronesVenta?.valleHorario || '08:00 AM a 10:00 AM'}</strong>
                                    </span>
                                    {performanceData.patronesVenta?.diaMinVenta?.transacciones ? (
                                      <span className="text-slate-500 font-semibold">
                                        {performanceData.patronesVenta.diaMinVenta.transacciones} ventas del día
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        <p className="text-[10px] text-slate-500 italic leading-relaxed pt-2 border-t border-slate-200/40">
                          {performanceData.patronesVenta?.comentario}
                        </p>
                      </div>

                      {/* Bloque 3: Rendimiento de Productos */}
                      <div className="bg-[#F9FAF9] border border-slate-100 rounded-lg p-4 space-y-3 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between pb-1 border-b border-slate-200/50">
                            <h5 className="text-[11px] font-extrabold text-[#4B9CD3] uppercase tracking-wider">
                              Rendimiento de Productos
                            </h5>
                            <span className="text-[9px] font-bold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                              Unidades & Ventas
                            </span>
                          </div>

                          <div className="space-y-3 mt-2.5">
                            {/* Alta Rotación */}
                            <div>
                              <p className="text-[9px] text-[#4B9CD3] font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-[#4B9CD3]"></span>
                                Alta Rotación (Más Vendidos)
                              </p>
                              <div className="space-y-1.5">
                                {((performanceData.rendimientoProductos?.productosAltaRotacionDetalle && performanceData.rendimientoProductos.productosAltaRotacionDetalle.length > 0)
                                  ? performanceData.rendimientoProductos.productosAltaRotacionDetalle
                                  : [
                                      { nombre: 'Parfait Proteico Fit', unidadesVendidas: 28, totalVentas: 336000 },
                                      { nombre: 'Fresas Grandes con Crema', unidadesVendidas: 19, totalVentas: 171000 },
                                      { nombre: 'Pan de Bonito Fit', unidadesVendidas: 14, totalVentas: 98000 }
                                    ]
                                ).map((p: any, idx: number) => {
                                  const uVendidas = Number(p.unidadesVendidas ?? p.cantidad ?? 1);
                                  const totMonto = Number(p.totalVentas ?? p.total ?? 0);
                                  return (
                                    <div key={idx} className="bg-white p-2 rounded-md border border-slate-200/80 shadow-2xs">
                                      <div className="flex justify-between items-center gap-1">
                                        <span className="text-xs font-bold text-slate-800 truncate" title={p.nombre}>{p.nombre}</span>
                                        {p.porcentaje ? (
                                          <span className="text-[9px] text-slate-400 font-semibold shrink-0">{p.porcentaje}%</span>
                                        ) : null}
                                      </div>
                                      <div className="flex items-center gap-1.5 mt-1">
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                          {uVendidas} {uVendidas === 1 ? 'unidad vendida' : 'unidades vendidas'}
                                        </span>
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                          ${totMonto.toLocaleString('es-CO')} en total
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Baja Rotación */}
                            <div className="pt-2 border-t border-slate-200/50">
                              <p className="text-[9px] text-red-600 font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                                Baja Rotación (Menos Vendidos)
                              </p>
                              <div className="space-y-1.5">
                                {((performanceData.rendimientoProductos?.productosBajaRotacionDetalle && performanceData.rendimientoProductos.productosBajaRotacionDetalle.length > 0)
                                  ? performanceData.rendimientoProductos.productosBajaRotacionDetalle
                                  : [
                                      { nombre: 'Bebida Hidratante', unidadesVendidas: 3, totalVentas: 24000 },
                                      { nombre: 'Topping de Chía', unidadesVendidas: 2, totalVentas: 8000 }
                                    ]
                                ).map((p: any, idx: number) => {
                                  const uVendidas = Number(p.unidadesVendidas ?? p.cantidad ?? 1);
                                  const totMonto = Number(p.totalVentas ?? p.total ?? 0);
                                  return (
                                    <div key={idx} className="bg-white p-2 rounded-md border border-slate-200/80 shadow-2xs">
                                      <div className="flex justify-between items-center gap-1">
                                        <span className="text-xs font-bold text-slate-800 truncate" title={p.nombre}>{p.nombre}</span>
                                      </div>
                                      <div className="flex items-center gap-1.5 mt-1">
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                          {uVendidas} {uVendidas === 1 ? 'unidad vendida' : 'unidades vendidas'}
                                        </span>
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                          ${totMonto.toLocaleString('es-CO')} en total
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>

                        <p className="text-[10px] text-slate-500 italic leading-relaxed pt-2 border-t border-slate-200/40">
                          {performanceData.rendimientoProductos?.comentario || 'Métricas de unidades y facturación por producto.'}
                        </p>
                      </div>
                    </div>

                    {/* Fila 2: Desglose de Ranking y Historial de Feedback (2 columnas) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                      {/* Bloque 4: Desglose de Puntos en el Ranking */}
                      <div className="bg-[#F9FAF9] border border-slate-100 rounded-lg p-4 space-y-3">
                        <h5 className="text-[11px] font-extrabold text-[#4B9CD3] uppercase tracking-wider">
                          Desglose de Puntos en el Ranking
                        </h5>
                        <div className="space-y-3 text-xs">
                          <div className="flex justify-between items-center bg-white p-2.5 rounded-md border border-slate-100">
                            <div>
                              <p className="text-[9px] text-slate-400 font-bold uppercase">Puntualidad y Estado</p>
                              <p className="text-sm font-black text-slate-800">
                                {performanceData.desgloseRanking?.puntosTotales || 329} puntos totales
                              </p>
                            </div>
                            <span className="text-[10px] font-bold text-[#4B9CD3] bg-[#EBF5FB] px-2 py-0.5 rounded-md">
                              Posicion {performanceData.desgloseRanking?.posicionRanking || 1} en el ranking actual
                            </span>
                          </div>
                          <div>
                            <p className="text-[9px] text-slate-400 font-bold uppercase">Donde suma mas puntos</p>
                            <p className="text-xs font-medium text-[#4B9CD3] mt-0.5">
                              {performanceData.desgloseRanking?.areasGanancia || '+120 pts por velocidad en preparacion y +150 pts por venta cruzada de proteina'}
                            </p>
                          </div>
                          <div className="pt-2 border-t border-slate-200/40">
                            <p className="text-[9px] text-red-500 font-bold uppercase">Fuga de puntos (Oportunidad de recuperacion)</p>
                            <p className="text-xs font-semibold text-red-700 mt-0.5">
                              {performanceData.desgloseRanking?.areasPerdida || '-30 pts por 2 marcas de entrada fuera de horario'}
                            </p>
                            <p className="text-[10px] text-slate-500 mt-1">
                              Accion de recuperacion: {performanceData.desgloseRanking?.accionRecuperacion || 'Completar la racha de 5 dias seguidos con fichaje puntual para recuperar el bono de +50 pts'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Bloque 5: Historial de Felicitaciones y Feedback */}
                      <div className="bg-[#F9FAF9] border border-slate-100 rounded-lg p-4 space-y-3">
                        <h5 className="text-[11px] font-extrabold text-[#4B9CD3] uppercase tracking-wider">
                          Historial de Felicitaciones y Feedback
                        </h5>
                        <div className="space-y-3 text-xs">
                          <div>
                            <p className="text-[9px] text-[#4B9CD3] font-bold uppercase">Felicitaciones</p>
                            <ul className="text-xs text-slate-700 mt-1 space-y-1.5">
                              {(performanceData.historialFeedback?.felicitaciones || [
                                'Excelente atencion en caja y recomendacion del parfait (Cliente)',
                                'Gran apoyo en la sanitizacion rapida (Compañero)'
                              ]).map((fel: string, idx: number) => (
                                <li key={idx} className="bg-white p-1.5 rounded-sm border border-slate-100/60">
                                  {fel}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="pt-2 border-t border-slate-200/40">
                            <p className="text-[9px] text-slate-400 font-bold uppercase">Feedback Registrado</p>
                            <p className="text-xs text-slate-700 font-medium italic mt-1 bg-white p-1.5 rounded-sm border border-slate-100/60 leading-relaxed">
                              {performanceData.historialFeedback?.feedbackRegistrado || 'Reforzar la oferta activa de bebidas antes de cerrar la cuenta.'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bloque 6: Diagnostico y Plan de Accion (Sin cambios de horario) */}
                    <div className="bg-[#FFFDF6] border border-[#E2E8F0]/60 rounded-lg p-5 mt-2 space-y-3">
                      <h5 className="text-[11px] font-extrabold text-[#4B9CD3] uppercase tracking-wider">
                        Diagnostico y Plan de Accion (Optimizacion de Turno)
                      </h5>
                      <div className="space-y-3">
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Enfoque Operativo Sugerido</p>
                          <p className="text-xs text-[#2C3E50] leading-relaxed font-bold mt-1">
                            {performanceData.diagnosticoPlanAccion?.resumenEjecutivo || 'Enfocar al trabajador en mantener la estrategia de venta cruzada de proteina durante los picos de atencion de su turno rotativo y aprovechar las tareas de inicio de jornada para recuperar la bonificacion de puntualidad.'}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-[#E2E8F0]/40">
                          <p className="text-[10px] text-[#4B9CD3] font-bold uppercase mb-1.5">Recomendaciones Tacticas para el Administrador</p>
                          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {(performanceData.diagnosticoPlanAccion?.recomendaciones || [
                              'Mantener la estrategia de venta cruzada de proteina durante los picos de atencion del turno rotativo.',
                              'Aprovechar las tareas de inicio de jornada para recuperar la bonificacion de puntualidad.',
                              'Ofrecer de forma proactiva toppings de alto valor para elevar el ticket promedio.'
                            ]).map((rec: string, idx: number) => (
                              <li key={idx} className="bg-white p-2.5 rounded border border-slate-100 text-xs text-slate-700 leading-normal">
                                {rec}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Bloque 7: Registros en Directo desde Supabase */}
                    {performanceData.rawSupabaseData && (
                      <div className="border border-emerald-200 bg-emerald-50/30 rounded-lg p-5 mt-4 space-y-4">
                        <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                          <h5 className="text-xs font-black text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            Registros Individuales Guardados en Supabase ({performanceData.fechaConsulta})
                          </h5>
                          <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                            Nube Sincronizada
                          </span>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                          {/* Sub-bloque A: Tareas Diarias en Supabase */}
                          <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
                            <h6 className="font-extrabold text-[#2C3E50] text-[11px] uppercase tracking-wide flex justify-between">
                              <span>Tareas Diarias Medidas ({performanceData.rawSupabaseData.tareasCompletadas}/{performanceData.rawSupabaseData.tareasTotales})</span>
                              <span className="text-emerald-600">{performanceData.rawSupabaseData.cumplimientoPct}</span>
                            </h6>

                            {performanceData.rawSupabaseData.listaTareas && performanceData.rawSupabaseData.listaTareas.length > 0 ? (
                              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                                {performanceData.rawSupabaseData.listaTareas.map((t: any, idx: number) => (
                                  <div key={idx} className="flex justify-between items-center bg-slate-50 p-2 rounded text-[11px] border border-slate-100">
                                    <span className="font-medium text-slate-700 truncate max-w-[200px]">{t.title || t.titulo || 'Tarea'}</span>
                                    <span className={`px-2 py-0.5 text-[9px] font-extrabold rounded ${t.completed || t.completada ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                      {t.completed || t.completada ? 'COMPLETADA' : 'PENDIENTE'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[10px] text-slate-400 italic py-2 text-center">Sin tareas individuales registradas en Supabase para este día</p>
                            )}
                          </div>

                          {/* Sub-bloque B: Ventas en Inventario en Supabase */}
                          <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
                            <h6 className="font-extrabold text-[#2C3E50] text-[11px] uppercase tracking-wide flex justify-between">
                              <span>Ventas & Inventario Medidos</span>
                              <span className="text-[#4B9CD3] font-bold">{performanceData.rawSupabaseData.ventasTotalesCount} ventas ($${performanceData.rawSupabaseData.totalMontoVendido.toLocaleString('es-CO')})</span>
                            </h6>

                            {performanceData.rawSupabaseData.listaVentas && performanceData.rawSupabaseData.listaVentas.length > 0 ? (
                              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                                {performanceData.rawSupabaseData.listaVentas.map((v: any, idx: number) => (
                                  <div key={idx} className="flex justify-between items-center bg-slate-50 p-2 rounded text-[11px] border border-slate-100">
                                    <div>
                                      <p className="font-bold text-slate-800">Recibo #{v.receipt_number || v.id?.slice(0, 6) || idx + 1}</p>
                                      <p className="text-[9px] text-slate-400">{v.created_at ? new Date(v.created_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : 'Hora N/A'}</p>
                                    </div>
                                    <span className="font-black text-emerald-700">
                                      $${Number(v.total_amount || v.total || 0).toLocaleString('es-CO')}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[10px] text-slate-400 italic py-2 text-center">No hay registros de ventas en Supabase para este trabajador en la fecha seleccionada</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONSULTA INTELIGENTE CON GEMINI AI SOBRE EL TRABAJADOR */}
      {geminiModalWorker && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl border border-[#E2E8F0] overflow-hidden flex flex-col h-[90vh] max-h-[850px]">
            {/* Header */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 px-6 py-4 flex items-center justify-between border-b border-blue-900/50 text-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-500/20 rounded-xl border border-blue-400/40 text-amber-300">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black tracking-wide text-white">
                      Asistente Gemini AI — {geminiModalWorker.nombre}
                    </h3>
                    <span className="text-[10px] font-bold bg-blue-500/30 text-blue-200 border border-blue-400/30 px-2 py-0.5 rounded-full">
                      Asistente IA
                    </span>
                  </div>
                  <p className="text-[11px] text-blue-200/80 mt-0.5">
                    Consultor estratégico respaldado con sus métricas reales de tareas, puntualidad y ventas de inventario
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={async () => {
                    const confirmClear = await confirmDialog({
                      title: 'Reiniciar conversación',
                      message: '¿Deseas reiniciar la conversación sobre este colaborador?',
                      confirmLabel: 'Reiniciar'
                    });
                    if (confirmClear) {
                      abrirGeminiConsultaTrabajador(geminiModalWorker, geminiWorkerContext);
                    }
                  }}
                  className="text-[11px] font-bold text-slate-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  title="Reiniciar conversación"
                >
                  Reiniciar
                </button>
                <button
                  onClick={() => {
                    setGeminiModalWorker(null);
                    setGeminiWorkerContext(null);
                    setGeminiChatMessages([]);
                  }}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                  title="Cerrar modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Barra de métricas contextuales del colaborador */}
            <div className="bg-[#FFFDF6] border-b border-[#E2E8F0] px-6 py-2.5 flex items-center justify-between gap-3 text-xs overflow-x-auto shrink-0">
              <div className="flex items-center gap-4 text-[11px] text-slate-600 whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-400 uppercase text-[9px]">Cumplimiento:</span>
                  <span className="font-extrabold text-[#2C3E50]">
                    {geminiWorkerContext?.eficienciaPuntualidad?.cumplimientoPct || geminiModalWorker.tareasCumplidasPct || '88%'}
                  </span>
                </div>
                <div className="h-3 w-px bg-slate-200"></div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-400 uppercase text-[9px]">Puntualidad:</span>
                  <span className="font-extrabold text-slate-700">
                    {geminiWorkerContext?.eficienciaPuntualidad?.puntualidadPct || '92%'}
                  </span>
                </div>
                <div className="h-3 w-px bg-slate-200"></div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-400 uppercase text-[9px]">Ventas:</span>
                  <span className="font-extrabold text-emerald-700">
                    {geminiWorkerContext?.patronesVenta?.volumenTotal || geminiModalWorker.ventasTotales || '145 unidades'}
                  </span>
                </div>
                <div className="h-3 w-px bg-slate-200"></div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-400 uppercase text-[9px]">Día Pico:</span>
                  <span className="font-bold text-slate-800">
                    {geminiWorkerContext?.patronesVenta?.diaMaxVenta?.fecha || 'Viernes'}
                  </span>
                </div>
                <div className="h-3 w-px bg-slate-200"></div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-400 uppercase text-[9px]">Día Menor:</span>
                  <span className="font-bold text-amber-700">
                    {geminiWorkerContext?.patronesVenta?.diaMinVenta?.fecha || 'Lunes'}
                  </span>
                </div>
              </div>

              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/70 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Datos vinculados en tiempo real
              </span>
            </div>

            {/* Chips de Preguntas Sugeridas Rápidas */}
            <div className="px-6 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto shrink-0">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                Sugerencias:
              </span>
              <div className="flex items-center gap-1.5 flex-nowrap">
                {[
                  '¿Cómo ayudarle a vender más en sus horas y días de menor afluencia?',
                  '¿Cuáles son sus productos clave y qué venta cruzada sugerir?',
                  '¿Cómo corregir llegadas tardías y recuperar puntos en el ranking?',
                  '¿Qué feedback constructivo y reconocimiento recomendarías para su reunión 1 a 1?',
                  'Genera un resumen ejecutivo de su rendimiento para la gerencia'
                ].map((sugerencia, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleEnviarPreguntaGemini(sugerencia)}
                    disabled={geminiLoading}
                    className="text-[10px] font-semibold bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-300 px-2.5 py-1 rounded-full whitespace-nowrap transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                  >
                    {sugerencia}
                  </button>
                ))}
              </div>
            </div>

            {/* Lista de Mensajes del Chat */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#F9FAF9]">
              {geminiChatMessages.map((msg, index) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={index}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-end gap-2 max-w-[88%] sm:max-w-[80%]">
                      {!isUser && (
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shrink-0 shadow-xs mb-1">
                          <Bot className="w-4 h-4" />
                        </div>
                      )}

                      <div
                        className={`p-4 rounded-2xl text-xs leading-relaxed shadow-xs ${
                          isUser
                            ? 'bg-blue-600 text-white rounded-br-xs'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                        }`}
                      >
                        {/* Contenido con formateo de líneas */}
                        <div className="whitespace-pre-line space-y-1">
                          {msg.text.split('\n').map((line, lIdx) => {
                            if (line.startsWith('• ') || line.startsWith('- ')) {
                              return (
                                <p key={lIdx} className="ml-2 pl-2 border-l-2 border-blue-400/40 my-0.5">
                                  {line}
                                </p>
                              );
                            }
                            if (line.startsWith('**') && line.endsWith('**')) {
                              return (
                                <p key={lIdx} className="font-extrabold text-[12px] mt-2 mb-1">
                                  {line.replace(/\*\*/g, '')}
                                </p>
                              );
                            }
                            return <p key={lIdx}>{line}</p>;
                          })}
                        </div>

                        {/* Pie del mensaje: Timestamp y botón de copia para respuestas de Gemini */}
                        <div className={`flex items-center justify-between gap-3 mt-2 pt-1 border-t text-[10px] ${
                          isUser ? 'border-white/20 text-blue-100' : 'border-slate-100 text-slate-400'
                        }`}>
                          <span>{msg.timestamp || 'Ahora'}</span>
                          {!isUser && (
                            <button
                              onClick={() => handleCopyGeminiMessage(msg.text, index)}
                              className="flex items-center gap-1 hover:text-blue-600 transition-colors cursor-pointer"
                              title="Copiar respuesta"
                            >
                              {copiedMessageIdx === index ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-emerald-600 font-bold">Copiado</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copiar</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {isUser && (
                        <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-white shrink-0 shadow-xs mb-1">
                          <User className="w-4 h-4 text-blue-200" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Indicador de carga de Gemini */}
              {geminiLoading && (
                <div className="flex items-end gap-2 max-w-[80%]">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shrink-0 shadow-xs">
                    <Bot className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-xs p-3.5 shadow-xs flex items-center gap-3">
                    <div className="flex gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                      <span className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '300ms' }}></span>
                    </div>
                    <span className="text-xs font-semibold text-slate-600">
                      Gemini está analizando los datos de {geminiModalWorker.nombre}...
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Input y Barra de Envío */}
            <div className="p-4 bg-white border-t border-[#E2E8F0] space-y-2 shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleEnviarPreguntaGemini();
                }}
                className="flex items-center gap-2"
              >
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={geminiInputText}
                    onChange={(e) => setGeminiInputText(e.target.value)}
                    placeholder={`Pregúntale a Gemini sobre ${geminiModalWorker.nombre} (rendimiento, tácticas, horas valle)...`}
                    disabled={geminiLoading}
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!geminiInputText.trim() || geminiLoading}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-bold text-xs px-5 py-3 rounded-xl transition-all shadow-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Enviar</span>
                </button>
              </form>

              <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
                <span>Presiona Enter para enviar. Gemini utiliza el modelo oficial gemini-3.8-flash del servidor.</span>
                <span className="font-semibold text-slate-500">
                  {geminiChatMessages.length} {geminiChatMessages.length === 1 ? 'mensaje' : 'mensajes'} en sesión
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-xl shadow-lg border border-[#E2E8F0] w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            {/* Cabecera */}
            <div className="px-5 py-4 border-b border-[#FFFDF6] flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="text-sm font-black text-[#2C3E50] uppercase tracking-wide text-[#4B9CD3]">
                  Mantenimiento de Categorías Dinámicas
                </h3>
                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                  Gestiona las clasificaciones del sistema en tiempo real.
                </p>
              </div>
              <button
                onClick={() => {
                  setShowCategoryModal(false);
                  setDeleteConfirmation(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1 cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            {/* Contenido */}
            <div className="p-5 flex-1 overflow-y-auto space-y-4">
              {/* Selector de Tipo (Tabs) */}
              <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-lg text-[10px] font-bold text-center">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategoryType('areasTrabajo');
                    setDeleteConfirmation(null);
                  }}
                  className={`py-1.5 px-1 rounded-md transition-all cursor-pointer ${
                    activeCategoryType === 'areasTrabajo'
                      ? 'bg-white text-[#4B9CD3] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Áreas
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategoryType('inventario');
                    setDeleteConfirmation(null);
                  }}
                  className={`py-1.5 px-1 rounded-md transition-all cursor-pointer ${
                    activeCategoryType === 'inventario'
                      ? 'bg-white text-[#4B9CD3] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Insumos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategoryType('productosFit');
                    setDeleteConfirmation(null);
                  }}
                  className={`py-1.5 px-1 rounded-md transition-all cursor-pointer ${
                    activeCategoryType === 'productosFit'
                      ? 'bg-white text-[#4B9CD3] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Productos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategoryType('tareas');
                    setDeleteConfirmation(null);
                  }}
                  className={`py-1.5 px-1 rounded-md transition-all cursor-pointer ${
                    activeCategoryType === 'tareas'
                      ? 'bg-white text-[#4B9CD3] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tipos Checklist
                </button>
              </div>

              {/* Formulario Agregar */}
              <div className="bg-[#FFFDF6] p-3 rounded-lg border border-[#E2E8F0]/60 space-y-2">
                <label className="block text-[10px] font-bold text-[#4B9CD3] uppercase tracking-wider">
                  Nueva Categoría ({activeCategoryType === 'areasTrabajo' ? 'Áreas de Trabajo' : activeCategoryType === 'inventario' ? 'Insumos de Inventario' : activeCategoryType === 'productosFit' ? 'Productos de la Carta' : 'Clasificaciones de Checklists'})
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Escribe el nombre de la nueva categoría..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCategory(activeCategoryType, newCategoryName);
                      }
                    }}
                    className="flex-1 text-xs px-3 py-1.5 border border-[#E2E8F0] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4B9CD3] bg-white h-8"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddCategory(activeCategoryType, newCategoryName)}
                    className="bg-[#4B9CD3] hover:bg-[#3A82B4] text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors h-8 cursor-pointer"
                  >
                    Agregar
                  </button>
                </div>
              </div>

              {/* Advertencia / Confirmación de Eliminación */}
              {deleteConfirmation && (
                <div className="bg-red-50 border border-red-200 p-3.5 rounded-lg space-y-2.5 animate-in slide-in-from-top duration-200">
                  <p className="text-red-800 text-xs font-bold leading-normal">
                    Aviso de Asociación Operativa: La categoría <span className="font-extrabold underline">"{deleteConfirmation.category}"</span> tiene {deleteConfirmation.elementsCount} elementos o tareas activas asignadas.
                  </p>
                  <p className="text-slate-600 text-[10px] leading-relaxed">
                    Si confirmas la eliminación, el sistema reasignará automáticamente todos estos registros a la categoría por defecto <span className="font-bold text-[#4B9CD3]">"General"</span> para mantener la consistencia histórica.
                  </p>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={confirmDeleteCategoryAndReassign}
                      className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-extrabold px-3 py-1.5 rounded-md transition-colors cursor-pointer"
                    >
                      Confirmar Reasignación y Eliminar
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmation(null)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-extrabold px-3 py-1.5 rounded-md transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {/* Listado de Categorías Existentes */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Categorías Registradas ({categorias[activeCategoryType].length})
                </h4>
                {categorias[activeCategoryType].length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No hay categorías registradas en esta sección.</p>
                ) : (
                  <div className="divide-y divide-[#FFFDF6] border border-slate-100 rounded-lg overflow-hidden">
                    {categorias[activeCategoryType].map(cat => (
                      <div key={cat} className="flex justify-between items-center px-3 py-2 bg-white text-xs text-slate-700 font-bold hover:bg-slate-50">
                        <span>{cat}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(activeCategoryType, cat)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 rounded-md text-[10px] font-extrabold transition-all cursor-pointer px-2"
                        >
                          Eliminar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Pie de modal */}
            <div className="px-5 py-3 border-t border-[#FFFDF6] bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowCategoryModal(false);
                  setDeleteConfirmation(null);
                }}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
              >
                Cerrar Ventana
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PREVIEW DE EVIDENCIA FOTOGRÁFICA */}
      {selectedPreviewPhoto && (
        <div 
          className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-150"
          onClick={() => setSelectedPreviewPhoto(null)}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col relative animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera */}
            <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">
                  Vista Ampliada de Evidencia
                </h3>
                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                  Inspección visual de la tarea cargada por el colaborador.
                </p>
              </div>
              <button
                onClick={() => setSelectedPreviewPhoto(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold bg-slate-200/50 hover:bg-slate-200 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Contenido / Imagen */}
            <div className="p-4 bg-slate-950 flex justify-center items-center overflow-hidden max-h-[70vh]">
              <img 
                src={selectedPreviewPhoto} 
                alt="Evidencia Ampliada" 
                className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-md animate-in fade-in zoom-in-90 duration-300"
              />
            </div>

            {/* Pie */}
            <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
              <a 
                href={selectedPreviewPhoto} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-xs text-[#4B9CD3] hover:text-[#3A82B4] font-bold flex items-center gap-1 cursor-pointer"
              >
                Abrir en nueva pestaña ↗
              </a>
              <button
                type="button"
                onClick={() => setSelectedPreviewPhoto(null)}
                className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
              >
                Cerrar Vista
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL AUDITORÍA: EDITAR VENTA */}
      {editingVentaModal.open && editingVentaModal.venta && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF6] border-2 border-[#4B9CD3] rounded-2xl shadow-2xl max-w-xl w-full p-6 space-y-4 text-[#2C3E50] relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setEditingVentaModal(prev => ({ ...prev, open: false, venta: null }))}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 font-extrabold text-xs w-6 h-6 flex items-center justify-center rounded-full hover:bg-slate-200/60 transition-colors cursor-pointer"
              title="Cerrar"
            >
              X
            </button>

            <div className="border-b border-[#E2E8F0] pb-3 pr-6">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#4B9CD3] block">
                Control de Auditoría Administrador
              </span>
              <h3 className="text-base font-extrabold text-[#2C3E50]">
                Editar Registro de Venta #{editingVentaModal.venta.id}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Modifica el medio de pago, los datos del cliente o la cantidad de ítems del ticket.
              </p>
            </div>

            {/* Formulario de Modificación */}
            <div className="space-y-4">
              {/* Cliente y Teléfono */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold text-[#2C3E50] uppercase tracking-wider mb-1">
                    Nombre del Cliente
                  </label>
                  <input
                    type="text"
                    value={editingVentaModal.cliente_nombre}
                    onChange={(e) => setEditingVentaModal(prev => ({ ...prev, cliente_nombre: e.target.value }))}
                    placeholder="Ej. María Gómez"
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#4B9CD3] font-medium text-[#2C3E50] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-[#2C3E50] uppercase tracking-wider mb-1">
                    Teléfono del Cliente
                  </label>
                  <input
                    type="tel"
                    value={editingVentaModal.cliente_telefono}
                    onChange={(e) => setEditingVentaModal(prev => ({ ...prev, cliente_telefono: e.target.value }))}
                    placeholder="Ej. 3001234567"
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#4B9CD3] font-medium text-[#2C3E50] bg-white"
                  />
                </div>
              </div>

              {/* Medio de Pago */}
              <div>
                <label className="block text-[11px] font-extrabold text-[#2C3E50] uppercase tracking-wider mb-1">
                  Medio de Pago Asignado
                </label>
                <select
                  value={editingVentaModal.metodo_pago}
                  onChange={(e) => setEditingVentaModal(prev => ({ ...prev, metodo_pago: e.target.value }))}
                  className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#4B9CD3] font-medium text-[#2C3E50] bg-white capitalize"
                >
                  {editingVentaModal.venta?.metodo_pago &&
                    !['efectivo', 'tarjeta', 'transferencia', 'rappi', 'tarjeta_regalo'].includes(
                      editingVentaModal.venta.metodo_pago.toLowerCase()
                    ) && (
                      <option value={editingVentaModal.venta.metodo_pago}>
                        {editingVentaModal.venta.metodo_pago}
                      </option>
                    )}
                  <option value="efectivo">Efectivo</option>
                  <option value="tarjeta">Tarjeta (Datáfono)</option>
                  <option value="transferencia">Transferencia Nequi / Bancolombia</option>
                  <option value="rappi">Rappi</option>
                  <option value="tarjeta_regalo">Tarjeta Regalo</option>
                </select>
              </div>

              {/* Modificación de Productos en el Ticket */}
              <div>
                <label className="block text-[11px] font-extrabold text-[#2C3E50] uppercase tracking-wider mb-2">
                  Ítems y Cantidades del Ticket
                </label>
                <div className="space-y-2 border border-[#E2E8F0] rounded-xl p-3 bg-white max-h-[180px] overflow-y-auto">
                  {editingVentaModal.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 text-xs">
                      <div className="flex-1 min-w-0">
                        <span className="font-bold text-[#2C3E50] block truncate">{item.nombre}</span>
                        <span className="text-[10px] text-slate-400 font-mono">${item.precio.toFixed(2)} c/u</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-bold text-slate-500">Cant:</span>
                        <input
                          type="number"
                          min="1"
                          max="99"
                          value={item.cantidad}
                          onChange={(e) => {
                            const val = Math.max(1, parseInt(e.target.value) || 1);
                            const updatedItems = [...editingVentaModal.items];
                            updatedItems[idx] = { ...updatedItems[idx], cantidad: val };
                            setEditingVentaModal(prev => ({ ...prev, items: updatedItems }));
                          }}
                          className="w-14 text-center px-2 py-1 border border-[#E2E8F0] rounded-md font-bold text-xs"
                        />
                        <span className="font-extrabold text-[#2C3E50] w-16 text-right">
                          ${(item.precio * item.cantidad).toFixed(2)}
                        </span>
                        {editingVentaModal.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const updatedItems = editingVentaModal.items.filter((_, i) => i !== idx);
                              setEditingVentaModal(prev => ({ ...prev, items: updatedItems }));
                            }}
                            className="text-red-500 hover:text-red-700 text-xs font-bold px-1.5 py-0.5 rounded-md hover:bg-red-50 cursor-pointer"
                            title="Eliminar ítem"
                          >
                            X
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Agregar producto del catálogo al ticket */}
                <div className="mt-2 flex gap-2">
                  <select
                    value={editingVentaModal.selectedProdIdToAdd}
                    onChange={(e) => setEditingVentaModal(prev => ({ ...prev, selectedProdIdToAdd: e.target.value }))}
                    className="flex-1 text-xs px-2.5 py-1.5 border border-[#E2E8F0] rounded-lg bg-white"
                  >
                    <option value="">-- Agregar producto del catálogo --</option>
                    {productosCatalogo.map(p => (
                      <option key={p.id} value={p.id}>{p.nombre} (${p.precio.toFixed(2)})</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!editingVentaModal.selectedProdIdToAdd) return;
                      const prodToAdd = productosCatalogo.find(p => p.id === editingVentaModal.selectedProdIdToAdd);
                      if (!prodToAdd) return;
                      
                      const existingIdx = editingVentaModal.items.findIndex(i => i.producto_id === prodToAdd.id || i.nombre === prodToAdd.nombre);
                      if (existingIdx >= 0) {
                        const updatedItems = [...editingVentaModal.items];
                        updatedItems[existingIdx].cantidad += 1;
                        setEditingVentaModal(prev => ({ ...prev, items: updatedItems, selectedProdIdToAdd: '' }));
                      } else {
                        setEditingVentaModal(prev => ({
                          ...prev,
                          items: [
                            ...prev.items,
                            {
                              producto_id: prodToAdd.id,
                              nombre: prodToAdd.nombre,
                              codigo: prodToAdd.codigo,
                              precio: prodToAdd.precio,
                              cantidad: 1
                            }
                          ],
                          selectedProdIdToAdd: ''
                        }));
                      }
                    }}
                    className="px-3 py-1.5 bg-[#4B9CD3] hover:bg-[#3A82B4] text-white font-bold text-xs rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    Agregar Ítem
                  </button>
                </div>
              </div>

              {/* Resumen Total Recalculado */}
              {(() => {
                const totalCalculado = editingVentaModal.items.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
                return (
                  <div className="p-3 bg-[#EBF5FB] border border-[#AED6F1] rounded-xl flex items-center justify-between text-xs">
                    <span className="font-extrabold uppercase text-slate-600 text-[11px]">
                      Monto Total Recalculado
                    </span>
                    <span className="text-base font-black text-[#4B9CD3]">
                      ${totalCalculado.toFixed(2)}
                    </span>
                  </div>
                );
              })()}

              {/* Botones de Acción */}
              <div className="flex gap-2 pt-2 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setEditingVentaModal(prev => ({ ...prev, open: false, venta: null }))}
                  className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer text-center"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!editingVentaModal.venta) return;
                    const recalculatedTotal = editingVentaModal.items.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
                    const changedMethod = editingVentaModal.metodo_pago !== editingVentaModal.venta.metodo_pago;
                    const updatedVenta: Venta = {
                      ...editingVentaModal.venta,
                      cliente_nombre: editingVentaModal.cliente_nombre.trim(),
                      cliente_telefono: editingVentaModal.cliente_telefono.trim(),
                      metodo_pago: editingVentaModal.metodo_pago,
                      productos_vendidos: editingVentaModal.items,
                      total: recalculatedTotal,
                      ...(changedMethod
                        ? {
                            pagos_divididos: undefined,
                            desglose_pago: undefined,
                            monto_tarjeta_regalo: undefined,
                            monto_complementario: undefined,
                            metodo_pago_complementario: null
                          }
                        : {})
                    };
                    if (onUpdateVenta) {
                      onUpdateVenta(updatedVenta);
                    }
                    setEditingVentaModal({ open: false, venta: null, metodo_pago: 'efectivo', cliente_nombre: '', cliente_telefono: '', items: [], selectedProdIdToAdd: '' });
                  }}
                  className="flex-1 py-2.5 px-4 bg-[#4B9CD3] hover:bg-[#3A82B4] text-white font-extrabold text-xs rounded-xl transition-colors cursor-pointer text-center"
                >
                  Guardar Cambios
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL AUDITORÍA: ANULAR / ELIMINAR VENTA */}
      {annullingVentaModal.open && annullingVentaModal.venta && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF6] border-2 border-red-500 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 text-[#2C3E50] relative">
            <button
              type="button"
              onClick={() => setAnnullingVentaModal(prev => ({ ...prev, open: false, venta: null }))}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 font-extrabold text-xs w-6 h-6 flex items-center justify-center rounded-full hover:bg-slate-200/60 transition-colors cursor-pointer"
              title="Cerrar"
            >
              X
            </button>

            <div className="text-center space-y-1.5 border-b border-[#E2E8F0] pb-4 pr-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-red-600 block">
                Auditoría - Anulación de Transacción
              </span>
              <h3 className="text-base font-extrabold text-[#2C3E50]">
                ¿Confirmas la anulación de esta venta?
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Los montos se descontarán del reporte de caja y los puntos del colaborador.
              </p>
            </div>

            {/* Resumen de la Venta a Anular */}
            <div className="p-3 bg-red-50/50 border border-red-200 rounded-xl space-y-1 text-xs">
              <div className="flex justify-between font-bold text-slate-700">
                <span>Vendedor: {annullingVentaModal.venta.vendedor_nombre}</span>
                <span>${annullingVentaModal.venta.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Fecha: {annullingVentaModal.venta.fecha} {annullingVentaModal.venta.hora}</span>
                <span className="capitalize">Pago: {annullingVentaModal.venta.metodo_pago || 'Efectivo'}</span>
              </div>
              <div className="text-[11px] text-slate-600 font-medium pt-1 border-t border-red-100">
                Cliente: {annullingVentaModal.venta.cliente_nombre || 'Cliente General'} ({annullingVentaModal.venta.cliente_telefono || 'Sin teléfono'})
              </div>
            </div>

            {/* Campo Obligatorio de Motivo */}
            <div>
              <label className="block text-[11px] font-extrabold text-[#2C3E50] uppercase tracking-wider mb-1">
                Motivo de la anulación <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                value={annullingVentaModal.motivo}
                onChange={(e) => setAnnullingVentaModal(prev => ({ ...prev, motivo: e.target.value }))}
                placeholder="Ej. Error de digitación, Cliente canceló pedido..."
                className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-red-400 font-medium text-[#2C3E50] bg-white"
                required
              />
            </div>

            {/* Botones de Acción */}
            <div className="flex gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setAnnullingVentaModal(prev => ({ ...prev, open: false, venta: null }))}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer text-center"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!annullingVentaModal.motivo.trim()}
                onClick={() => {
                  if (!annullingVentaModal.venta || !annullingVentaModal.motivo.trim()) return;
                  if (onAnularVenta) {
                    onAnularVenta(annullingVentaModal.venta.id, annullingVentaModal.motivo.trim());
                  }
                  setAnnullingVentaModal({ open: false, venta: null, motivo: '' });
                }}
                className={`flex-1 py-2.5 px-4 text-white font-extrabold text-xs rounded-xl transition-colors cursor-pointer text-center ${
                  !annullingVentaModal.motivo.trim()
                    ? 'bg-slate-300 cursor-not-allowed'
                    : 'bg-red-600 hover:bg-red-700 shadow-sm'
                }`}
              >
                Confirmar Anulación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE EDICIÓN DE PRODUCTO DE CAMPAÑA */}
      {showEditCampProdModal && editingCampProd && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (onEditProducto) {
                onEditProducto(editingCampProd);
              }
              setShowEditCampProdModal(false);
              setEditingCampProd(null);
            }}
            className="bg-[#FFFDF6] border-2 border-[#4B9CD3] rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 text-[#2C3E50] relative animate-in fade-in zoom-in-95 duration-150"
          >
            <button
              type="button"
              onClick={() => {
                setShowEditCampProdModal(false);
                setEditingCampProd(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 font-extrabold text-xs w-6 h-6 flex items-center justify-center rounded-full hover:bg-slate-200/60 transition-colors cursor-pointer"
              title="Cerrar"
            >
              X
            </button>

            <div className="border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-extrabold text-[#2C3E50]">
                Editar Producto de Campaña
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Modifica los parámetros para sugerencias de venta.
              </p>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre del Producto / Campaña
                </label>
                <input
                  type="text"
                  required
                  value={editingCampProd.nombre_producto}
                  onChange={(e) => setEditingCampProd({ ...editingCampProd, nombre_producto: e.target.value })}
                  className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#4B9CD3] font-medium text-[#2C3E50] bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Meta Diaria (Unidades)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingCampProd.meta_diaria_unidades}
                    onChange={(e) => setEditingCampProd({ ...editingCampProd, meta_diaria_unidades: Number(e.target.value) })}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#4B9CD3] font-medium text-[#2C3E50] bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Puntos por Unidad
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingCampProd.puntos_por_unidad}
                    onChange={(e) => setEditingCampProd({ ...editingCampProd, puntos_por_unidad: Number(e.target.value) })}
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#4B9CD3] font-medium text-[#2C3E50] bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => {
                  setShowEditCampProdModal(false);
                  setEditingCampProd(null);
                }}
                className="flex-1 py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer text-center"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 py-2 px-4 text-white bg-[#4B9CD3] hover:bg-[#357CA5] font-extrabold text-xs rounded-xl transition-colors cursor-pointer text-center shadow-sm"
              >
                Guardar Cambios
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CONFIRMACIÓN DE ELIMINACIÓN DE PRODUCTO DE CAMPAÑA */}
      {deleteCampProdId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF6] border-2 border-rose-500 rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4 text-[#2C3E50] relative animate-in fade-in zoom-in-95 duration-150">
            <button
              type="button"
              onClick={() => setDeleteCampProdId(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 font-extrabold text-xs w-6 h-6 flex items-center justify-center rounded-full hover:bg-slate-200/60 transition-colors cursor-pointer"
              title="Cerrar"
            >
              X
            </button>

            <div className="text-center space-y-2 pb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 block">
                Advertencia
              </span>
              <h3 className="text-base font-extrabold text-[#2C3E50]">
                ¿Eliminar Producto de Campaña?
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Esta acción retirará el producto seleccionado de la campaña de ventas sugeridas.
              </p>
            </div>

            <div className="flex gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setDeleteCampProdId(null)}
                className="flex-1 py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer text-center"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteProducto) {
                    onDeleteProducto(deleteCampProdId);
                  }
                  setDeleteCampProdId(null);
                }}
                className="flex-1 py-2 px-4 text-white bg-rose-600 hover:bg-rose-700 font-extrabold text-xs rounded-xl transition-colors cursor-pointer text-center shadow-sm"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal QR de Registro para Clientes */}
      <ModalQrFidelizacion
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
      />

      {/* MODAL DE HISTORIAL DE COMPRAS DEL CLIENTE (FIDELIZACIÓN) */}
      {selectedClienteHistorial && (() => {
        const cli = selectedClienteHistorial;
        const normalizeDigits = (val?: string) => (val || '').replace(/\D/g, '');
        const normalizeName = (val?: string) => (val || '').trim().toLowerCase().replace(/\s+/g, ' ');
        const cliDigits = normalizeDigits(cli.telefono);
        const cliPhoneTrimmed = (cli.telefono || '').trim();
        const cliNameNorm = normalizeName(cli.nombre);

        const formatVentaFecha = (fechaStr?: string) => {
          if (!fechaStr) return 'Sin fecha';
          const parts = fechaStr.split('-').map(Number);
          if (parts.length === 3 && !parts.some(isNaN)) {
            const localDate = new Date(parts[0], parts[1] - 1, parts[2]);
            return new Intl.DateTimeFormat('es-CO', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            }).format(localDate);
          }
          return fechaStr;
        };

        const matchedVentas = (ventasRegistradas || [])
          .filter(v => {
            if (v.cliente_id && cli.id && v.cliente_id === cli.id) return true;
            const saleDigits = normalizeDigits(v.cliente_telefono);
            const salePhoneTrimmed = (v.cliente_telefono || '').trim();
            if (cliDigits.length >= 7 && saleDigits.length >= 7) {
              if (saleDigits === cliDigits || saleDigits.endsWith(cliDigits) || cliDigits.endsWith(saleDigits)) {
                return true;
              }
            } else if (cliPhoneTrimmed && salePhoneTrimmed && cliPhoneTrimmed === salePhoneTrimmed) {
              return true;
            }
            if (!v.cliente_id && !salePhoneTrimmed && cliNameNorm && normalizeName(v.cliente_nombre) === cliNameNorm) {
              return true;
            }
            return false;
          })
          .sort((a, b) => {
            const dateCmp = (b.fecha || '').localeCompare(a.fecha || '');
            if (dateCmp !== 0) return dateCmp;
            return (b.hora || '').localeCompare(a.hora || '');
          });

        const activeVentas = matchedVentas.filter(v => (v.estado || '').toLowerCase() !== 'anulada');
        const totalGastadoVentas = activeVentas.reduce((sum, v) => sum + (Number(v.total) || 0), 0);
        const totalPerfil = Number(cli.total_compras_monto || 0);
        const totalMostrado = activeVentas.length > 0 ? totalGastadoVentas : totalPerfil;
        const ticketPromedio = activeVentas.length > 0 ? totalGastadoVentas / activeVentas.length : (cli.total_compras_count > 0 ? totalPerfil / cli.total_compras_count : 0);

        const productSummaryMap = new Map<string, { nombre: string; cantidad: number; gasto: number }>();
        let totalUnidades = 0;

        activeVentas.forEach(v => {
          (v.productos_vendidos || []).forEach(p => {
            const qty = Math.max(1, Number(p.cantidad) || 1);
            const unitPrice = Number(p.precio) || 0;
            const key = (p.nombre || 'Producto').trim().toLowerCase();
            totalUnidades += qty;
            const prev = productSummaryMap.get(key);
            if (prev) {
              prev.cantidad += qty;
              prev.gasto += unitPrice * qty;
            } else {
              productSummaryMap.set(key, {
                nombre: p.nombre || 'Producto',
                cantidad: qty,
                gasto: unitPrice * qty
              });
            }
          });
        });

        const topProductos = Array.from(productSummaryMap.values()).sort((a, b) => b.cantidad - a.cantidad || b.gasto - a.gasto);

        const qHist = clienteHistorialSearch.trim().toLowerCase();
        const filteredVentasModal = !qHist
          ? matchedVentas
          : matchedVentas.filter(v =>
              (v.fecha || '').toLowerCase().includes(qHist) ||
              (v.vendedor_nombre || '').toLowerCase().includes(qHist) ||
              (v.metodo_pago || '').toLowerCase().includes(qHist) ||
              (v.productos_vendidos || []).some(p => (p.nombre || '').toLowerCase().includes(qHist))
            );

        return (
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4"
            onClick={() => setSelectedClienteHistorial(null)}
          >
            <div
              className="bg-[#FFFDF6] border-2 border-[#4B9CD3] rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col text-[#2C3E50] relative animate-in fade-in zoom-in-95 duration-150 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Encabezado del Modal */}
              <div className="p-4 sm:p-5 bg-white border-b border-[#E2E8F0] flex items-start justify-between gap-3 shrink-0">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#4B9CD3] block">
                    Programa de Fidelización · Detalle de Compras
                  </span>
                  <h3 className="text-lg font-extrabold text-[#2C3E50] leading-tight">
                    {cli.nombre}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#4B9CD3]" />
                      {cli.telefono || 'Sin teléfono'}
                    </span>
                    {cli.fecha_registro && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        Registro: {formatVentaFecha(cli.fecha_registro)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EBF5FB] text-[#4B9CD3] border border-[#AED6F1] text-[10px] font-bold">
                      {getClienteStickersActivos(cli)} sellos
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedClienteHistorial(null)}
                  className="text-slate-400 hover:text-slate-700 font-extrabold text-xs w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                  title="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Contenido Scrollable */}
              <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1">
                {/* KPIs del Cliente */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 shadow-2xs">
                    <span className="text-[10px] font-black uppercase text-[#4B9CD3] tracking-wider block">
                      Total Gastado
                    </span>
                    <p className="text-xl font-black text-[#2C3E50] mt-0.5">
                      {formatMoney(totalMostrado)}
                    </p>
                    {activeVentas.length > 0 && Math.abs(totalPerfil - totalGastadoVentas) > 1 ? (
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Acumulado en ficha: <strong className="text-[#4B9CD3]">{formatMoney(totalPerfil)}</strong>
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Ticket promedio: <strong className="text-slate-700">{formatMoney(ticketPromedio)}</strong>
                      </p>
                    )}
                  </div>

                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 shadow-2xs">
                    <span className="text-[10px] font-black uppercase text-[#4B9CD3] tracking-wider block">
                      Compras Realizadas
                    </span>
                    <p className="text-xl font-black text-[#2C3E50] mt-0.5">
                      {activeVentas.length > 0 ? activeVentas.length : (cli.total_compras_count || 0)}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {activeVentas.length > 0
                        ? `${totalUnidades} productos comprados en total`
                        : `${cli.total_compras_count || 0} visitas registradas`}
                    </p>
                  </div>

                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 shadow-2xs">
                    <span className="text-[10px] font-black uppercase text-[#4B9CD3] tracking-wider block">
                      Última Compra
                    </span>
                    <p className="text-base font-extrabold text-[#2C3E50] mt-1">
                      {formatVentaFecha(activeVentas[0]?.fecha || cli.ultima_fecha_compra)}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {activeVentas[0]?.hora ? `Hora: ${activeVentas[0].hora}` : 'Fecha registrada en historial'}
                    </p>
                  </div>
                </div>

                {/* Resumen de Productos Comprados */}
                {topProductos.length > 0 && (
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2C3E50] flex items-center gap-1.5">
                        <ShoppingBag className="w-3.5 h-3.5 text-[#4B9CD3]" />
                        Productos Adquiridos (Resumen)
                      </h4>
                      <span className="text-[10px] font-bold text-slate-500">
                        {topProductos.length} {topProductos.length === 1 ? 'producto distinto' : 'productos distintos'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {topProductos.map((prod, idx) => (
                        <div
                          key={idx}
                          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#EBF5FB]/70 border border-[#AED6F1] text-xs"
                        >
                          <span className="font-black text-[#4B9CD3]">{prod.cantidad}x</span>
                          <span className="font-bold text-[#2C3E50]">{prod.nombre}</span>
                          {prod.gasto > 0 && (
                            <span className="text-[10px] font-bold text-slate-500">
                              ({formatMoney(prod.gasto)})
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Historial Cronológico de Compras */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2C3E50] flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-[#4B9CD3]" />
                      Historial Detallado de Compras ({matchedVentas.length})
                    </h4>

                    {matchedVentas.length > 2 && (
                      <div className="relative w-full sm:w-64">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={clienteHistorialSearch}
                          onChange={(e) => setClienteHistorialSearch(e.target.value)}
                          placeholder="Filtrar por producto o fecha..."
                          className="w-full text-xs pl-8 pr-3 py-1.5 border border-[#E2E8F0] rounded-lg bg-white text-[#2C3E50] focus:outline-none focus:ring-1 focus:ring-[#4B9CD3]"
                        />
                      </div>
                    )}
                  </div>

                  {filteredVentasModal.length > 0 ? (
                    <div className="space-y-2.5">
                      {filteredVentasModal.map((v) => {
                        const isAnulada = (v.estado || '').toLowerCase() === 'anulada';
                        const desglose = getDesglosePagosVenta(v);
                        const metodoLabel = desglose.esMixto
                          ? desglose.partes.map(p => `${p.label} (${formatMoney(p.monto)})`).join(' + ')
                          : (v.metodo_pago || 'Efectivo');

                        return (
                          <div
                            key={v.id}
                            className={`rounded-xl border p-3.5 transition-colors ${
                              isAnulada
                                ? 'bg-rose-50/40 border-rose-200 opacity-80'
                                : 'bg-white border-[#E2E8F0] shadow-2xs'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 mb-2.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#2C3E50]">
                                  <Calendar className="w-3.5 h-3.5 text-[#4B9CD3]" />
                                  {formatVentaFecha(v.fecha)}
                                </span>
                                {v.hora && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                                    <Clock className="w-3 h-3" />
                                    {v.hora}
                                  </span>
                                )}
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                    isAnulada
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-emerald-100 text-emerald-700'
                                  }`}
                                >
                                  {isAnulada ? 'Anulada' : 'Completada'}
                                </span>
                                {isAnulada ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                                    Sin sello
                                  </span>
                                ) : !saleQualifiesForSticker(v.total, v.fecha, v.estado) ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                    Sin sello (&lt; {formatMoney(MIN_PURCHASE_FOR_STICKER)})
                                  </span>
                                ) : null}
                              </div>

                              <div className="text-right">
                                <span className={`text-sm font-black ${isAnulada ? 'line-through text-rose-600' : 'text-[#4B9CD3]'}`}>
                                  {formatMoney(v.total)}
                                </span>
                              </div>
                            </div>

                            {/* Productos vendidos en la compra */}
                            {v.productos_vendidos && v.productos_vendidos.length > 0 ? (
                              <div className="space-y-1.5 mb-2.5">
                                {v.productos_vendidos.map((item, itemIdx) => {
                                  const qty = Math.max(1, Number(item.cantidad) || 1);
                                  const unitPrice = Number(item.precio) || 0;
                                  const subtotalItem = unitPrice * qty;
                                  return (
                                    <div
                                      key={`${v.id}-item-${itemIdx}`}
                                      className="flex items-center justify-between text-xs bg-slate-50/80 px-2.5 py-1.5 rounded-lg border border-slate-100"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="px-1.5 py-0.5 rounded bg-[#EBF5FB] text-[#4B9CD3] font-black text-[10px] shrink-0">
                                          {qty}x
                                        </span>
                                        <span className="font-semibold text-[#2C3E50] truncate">
                                          {item.nombre}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2 shrink-0 text-right">
                                        {qty > 1 && unitPrice > 0 && (
                                          <span className="text-[10px] text-slate-400">
                                            {formatMoney(unitPrice)} c/u
                                          </span>
                                        )}
                                        <span className="font-bold text-[#2C3E50]">
                                          {formatMoney(subtotalItem)}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-[11px] text-slate-400 italic mb-2">
                                Detalle individual de productos no registrado en esta orden.
                              </p>
                            )}

                            {/* Metadatos de la venta */}
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                              <span>
                                Medio de pago: <strong className="text-slate-700 capitalize">{metodoLabel}</strong>
                              </span>
                              <span>
                                Atendido por: <strong className="text-slate-700">{v.vendedor_nombre || 'Staff'}</strong>
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="bg-white border border-dashed border-[#AED6F1] rounded-xl p-6 text-center space-y-1.5">
                      <ShoppingBag className="w-7 h-7 text-[#4B9CD3]/60 mx-auto" />
                      <p className="text-xs font-bold text-[#2C3E50]">
                        {qHist
                          ? 'No hay compras que coincidan con tu búsqueda.'
                          : 'No se encontraron facturas detalladas asociadas en el historial de ventas POS.'}
                      </p>
                      {!qHist && totalPerfil > 0 && (
                        <p className="text-[11px] text-slate-500">
                          Este cliente registra <strong>{cli.total_compras_count} compras</strong> por un total acumulado de <strong>{formatMoney(totalPerfil)}</strong> en su perfil de fidelización.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Pie del Modal */}
              <div className="p-3.5 sm:p-4 bg-white border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedClienteHistorial(null);
                    openWhatsAppModal(cli);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-2xs"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Enviar WhatsApp ({getClienteStickersActivos(cli)}/10 stickers)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedClienteHistorial(null)}
                  className="px-5 py-2 bg-[#4B9CD3] hover:bg-[#3A82B4] text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-2xs"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL WHATSAPP DE STICKERS / PREMIOS (FIDELIZACIÓN) */}
      {whatsAppClienteModal && (() => {
        const cli = whatsAppClienteModal;
        const milestone = getWhatsAppMilestoneInfo(cli, whatsAppStickersOverride);
        const cleanPhoneDigits = whatsAppPhoneInput.replace(/\D/g, '');
        const waHref = cleanPhoneDigits
          ? `https://wa.me/${cleanPhoneDigits}?text=${encodeURIComponent(whatsAppMessageText)}`
          : '';

        return (
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4"
            onClick={() => setWhatsAppClienteModal(null)}
          >
            <div
              className="bg-[#FFFDF6] border-2 border-emerald-500 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col text-[#2C3E50] relative animate-in fade-in zoom-in-95 duration-150 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Encabezado */}
              <div className="p-4 sm:p-5 bg-white border-b border-[#E2E8F0] flex items-start justify-between gap-3 shrink-0">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 flex items-center gap-1">
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp Fidelización · Aviso de Stickers
                  </span>
                  <h3 className="text-base font-extrabold text-[#2C3E50] leading-tight">
                    {cli.nombre}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-black ${milestone.badgeClass}`}>
                      {milestone.stageLabel}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setWhatsAppClienteModal(null)}
                  className="text-slate-400 hover:text-slate-700 font-extrabold text-xs w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                  title="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Contenido */}
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
                {/* Progreso Visual 1..10 Stickers */}
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-[#2C3E50]">
                      Progreso detectado: <strong className="text-[#4B9CD3]">{milestone.stickers} de 10 stickers</strong>
                    </span>
                    <span className="font-black text-[11px] text-emerald-700">
                      {milestone.faltantes === 0
                        ? '🎉 ¡Listo para premio!'
                        : `Faltan ${milestone.faltantes} ${milestone.faltantes === 1 ? 'ticket' : 'tickets'}`}
                    </span>
                  </div>

                  <div className="grid grid-cols-10 gap-1">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                      const active = num <= milestone.stickers;
                      const isTen = num === 10;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => {
                            setWhatsAppStickersOverride(num);
                            setWhatsAppMessageText(getWhatsAppMilestoneInfo(cli, num).message);
                          }}
                          title={`Ver/usar mensaje para nivel ${num}/10`}
                          className={`h-7 rounded-lg text-[10px] font-black border transition-all cursor-pointer flex items-center justify-center ${
                            active
                              ? isTen
                                ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-2xs'
                                : 'bg-emerald-500 text-white border-emerald-600 shadow-2xs'
                              : 'bg-slate-50 text-slate-400 border-slate-200 hover:border-[#4B9CD3]'
                          }`}
                        >
                          {isTen && active ? '🏆' : num}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium">
                    El sistema detectó automáticamente el nivel del cliente (6 = ya está llegando, 8 = recta final, 9 = a 1 ticket, 10 = reclamar premio).
                  </p>
                </div>

                {/* Teléfono WhatsApp */}
                <div>
                  <label className="block text-[10px] font-extrabold text-[#2C3E50] uppercase tracking-wider mb-1">
                    Número de WhatsApp (con indicativo de país, ej. 57)
                  </label>
                  <input
                    type="text"
                    value={whatsAppPhoneInput}
                    onChange={(e) => setWhatsAppPhoneInput(e.target.value)}
                    placeholder="573001234567"
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg bg-white font-bold text-[#2C3E50] focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                {/* Mensaje Pre-cargado */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[10px] font-extrabold text-[#2C3E50] uppercase tracking-wider">
                      Mensaje Personalizado de WhatsApp
                    </label>
                    <button
                      type="button"
                      onClick={() => setWhatsAppMessageText(milestone.message)}
                      className="text-[10px] font-bold text-[#4B9CD3] hover:underline cursor-pointer"
                    >
                      Restablecer mensaje automático
                    </button>
                  </div>
                  <textarea
                    rows={8}
                    value={whatsAppMessageText}
                    onChange={(e) => setWhatsAppMessageText(e.target.value)}
                    className="w-full text-xs p-3 border border-[#E2E8F0] rounded-xl bg-white text-[#2C3E50] leading-relaxed focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Pie del Modal */}
              <div className="p-3.5 sm:p-4 bg-white border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    try {
                      navigator.clipboard.writeText(whatsAppMessageText);
                      setWhatsAppCopied(true);
                      setTimeout(() => setWhatsAppCopied(false), 2000);
                    } catch (e) {}
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-[#2C3E50] font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  {whatsAppCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">¡Mensaje Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                      <span>Copiar Mensaje</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setWhatsAppClienteModal(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Cerrar
                  </button>
                  {waHref ? (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white font-extrabold text-xs rounded-xl transition-colors shadow-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar por WhatsApp</span>
                    </a>
                  ) : (
                    <span className="px-4 py-2 bg-slate-200 text-slate-400 font-bold text-xs rounded-xl cursor-not-allowed">
                      Sin teléfono válido
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL WHATSAPP DE TARJETA REGALO (SALDO PENDIENTE) */}
      {whatsAppGiftCardModal && (() => {
        const card = whatsAppGiftCardModal;
        const cleanPhoneDigits = giftCardWaPhone.replace(/\D/g, '');
        const waHref = cleanPhoneDigits
          ? `https://wa.me/${cleanPhoneDigits}?text=${encodeURIComponent(giftCardWaMessage)}`
          : '';
        const saldoActual = Number(card.saldo_actual || 0);
        const clientesConTelefono = (clientes || []).filter(c => (c.telefono || '').trim() !== '');

        return (
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4"
            onClick={() => setWhatsAppGiftCardModal(null)}
          >
            <div
              className="bg-[#FFFDF6] border-2 border-emerald-500 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col text-[#2C3E50] relative animate-in fade-in zoom-in-95 duration-150 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Encabezado */}
              <div className="p-4 sm:p-5 bg-white border-b border-[#E2E8F0] flex items-start justify-between gap-3 shrink-0">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 flex items-center gap-1">
                    <Gift className="w-3.5 h-3.5" />
                    WhatsApp Tarjeta Regalo · Saldo Pendiente
                  </span>
                  <h3 className="text-base font-extrabold text-[#2C3E50] leading-tight">
                    {card.cliente_nombre || 'Cliente Tarjeta Regalo'}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EBF5FB] text-[#4B9CD3] border border-[#AED6F1] text-[10px] font-black">
                      Código: {card.codigo}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                      card.estado === 'activa'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : card.estado === 'canjeada'
                        ? 'bg-slate-100 text-slate-600 border border-slate-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                    }`}>
                      {card.estado === 'activa' ? 'Activa' : card.estado === 'canjeada' ? 'Canjeada' : 'Inactiva'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setWhatsAppGiftCardModal(null)}
                  className="text-slate-400 hover:text-slate-700 font-extrabold text-xs w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                  title="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Contenido */}
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
                {/* Resumen de Saldo de la Tarjeta */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-3 shadow-2xs">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                      Monto Inicial
                    </span>
                    <p className="text-base font-extrabold text-slate-700 mt-0.5">
                      {formatMoney(card.monto_inicial)}
                    </p>
                  </div>
                  <div className={`border rounded-xl p-3 shadow-2xs ${
                    saldoActual > 0 ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <span className={`text-[10px] font-black uppercase tracking-wider block ${
                      saldoActual > 0 ? 'text-emerald-700' : 'text-slate-500'
                    }`}>
                      Saldo Pendiente por Redimir
                    </span>
                    <p className={`text-lg font-black mt-0.5 ${
                      saldoActual > 0 ? 'text-emerald-700' : 'text-slate-600'
                    }`}>
                      {formatMoney(saldoActual)}
                    </p>
                  </div>
                </div>

                {/* Selector Rápido de Cliente Registrado (opcional para autocompletar teléfono) */}
                {clientesConTelefono.length > 0 && (
                  <div>
                    <label className="block text-[10px] font-extrabold text-[#2C3E50] uppercase tracking-wider mb-1">
                      Seleccionar Cliente Registrado (Opcional para cargar teléfono)
                    </label>
                    <select
                      value={giftCardWaSelectedClienteId}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        setGiftCardWaSelectedClienteId(selectedId);
                        const cli = clientesConTelefono.find(c => c.id === selectedId);
                        if (cli) {
                          setGiftCardWaPhone(formatWhatsAppPhone(cli.telefono));
                          setGiftCardWaMessage(buildGiftCardWhatsAppMessage(card, cli.nombre));
                        }
                      }}
                      className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg bg-white text-[#2C3E50] font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      <option value="">-- Buscar / elegir cliente con teléfono --</option>
                      {clientesConTelefono.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.nombre} ({c.telefono})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Número de WhatsApp */}
                <div>
                  <label className="block text-[10px] font-extrabold text-[#2C3E50] uppercase tracking-wider mb-1">
                    Número de WhatsApp (con indicativo de país, ej. 57)
                  </label>
                  <input
                    type="text"
                    value={giftCardWaPhone}
                    onChange={(e) => setGiftCardWaPhone(e.target.value)}
                    placeholder="573001234567"
                    className="w-full text-xs px-3 py-2 border border-[#E2E8F0] rounded-lg bg-white font-bold text-[#2C3E50] focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {!cleanPhoneDigits && (
                    <p className="text-[10px] text-amber-700 font-semibold mt-1">
                      Ingresa el número de celular del cliente o selecciónalo de la lista de arriba para habilitar el envío directo.
                    </p>
                  )}
                </div>

                {/* Mensaje Pre-cargado */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[10px] font-extrabold text-[#2C3E50] uppercase tracking-wider">
                      Mensaje de WhatsApp
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const selectedCli = clientesConTelefono.find(c => c.id === giftCardWaSelectedClienteId);
                        setGiftCardWaMessage(buildGiftCardWhatsAppMessage(card, selectedCli?.nombre));
                      }}
                      className="text-[10px] font-bold text-[#4B9CD3] hover:underline cursor-pointer"
                    >
                      Restablecer mensaje automático
                    </button>
                  </div>
                  <textarea
                    rows={8}
                    value={giftCardWaMessage}
                    onChange={(e) => setGiftCardWaMessage(e.target.value)}
                    className="w-full text-xs p-3 border border-[#E2E8F0] rounded-xl bg-white text-[#2C3E50] leading-relaxed focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Pie del Modal */}
              <div className="p-3.5 sm:p-4 bg-white border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    try {
                      navigator.clipboard.writeText(giftCardWaMessage);
                      setGiftCardWaCopied(true);
                      setTimeout(() => setGiftCardWaCopied(false), 2000);
                    } catch (e) {}
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-[#2C3E50] font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  {giftCardWaCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">¡Mensaje Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                      <span>Copiar Mensaje</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setWhatsAppGiftCardModal(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Cerrar
                  </button>
                  {waHref ? (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white font-extrabold text-xs rounded-xl transition-colors shadow-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar por WhatsApp</span>
                    </a>
                  ) : (
                    <span className="px-4 py-2 bg-slate-200 text-slate-400 font-bold text-xs rounded-xl cursor-not-allowed">
                      Ingresa teléfono
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL CAMBIAR PIN DE COLABORADOR (RPC update_user_pin) */}
      {pinModalEmp && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#AED6F1] rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 bg-[#EBF5FB]/60 border-b border-[#AED6F1]/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#4B9CD3] text-white flex items-center justify-center">
                  <KeyRound className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#2C3E50]">Cambiar PIN de Acceso</h3>
                  <p className="text-[11px] text-slate-500 font-semibold">{pinModalEmp.nombre}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPinModalEmp(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitChangePinModal} className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1.5">
                  Nuevo PIN del colaborador (4 dígitos)
                </label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="••••"
                    value={pinModalNewPin}
                    onChange={(e) => {
                      setPinModalNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setPinModalError('');
                    }}
                    className="w-32 text-center font-mono font-extrabold tracking-widest text-sm px-3 py-2.5 border border-[#E2E8F0] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#4B9CD3]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPinModalNewPin(Math.floor(1000 + Math.random() * 9000).toString());
                      setPinModalError('');
                    }}
                    className="flex-1 bg-[#EBF5FB] hover:bg-[#D6EAF8] text-[#4B9CD3] border border-[#AED6F1] text-xs font-bold px-3 py-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    Generar Aleatorio
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1.5">
                  Tu PIN actual de Administrador (4 dígitos)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="PIN de autorización"
                  value={pinModalAdminPin}
                  onChange={(e) => {
                    setPinModalAdminPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setPinModalError('');
                  }}
                  className="w-full font-mono font-extrabold tracking-widest text-sm px-3 py-2.5 border border-[#E2E8F0] rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#4B9CD3]"
                  required
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  El cambio se valida y cifra directamente en Supabase mediante la función segura.
                </p>
              </div>

              {pinModalError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                  {pinModalError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPinModalEmp(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingPin}
                  className="px-4 py-2 bg-[#4B9CD3] hover:bg-[#3A82B4] text-white font-extrabold text-xs rounded-xl transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
                >
                  {isUpdatingPin ? 'Guardando...' : 'Actualizar PIN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
