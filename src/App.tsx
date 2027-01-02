/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import {
  Usuario,
  Tarea,
  DeviceView,
  ProductoPromocion,
  RegistroVenta,
  Fichaje,
  Incidencia,
  Anuncio,
  Feedback,
  InventarioItem,
  TurnoSemanal,
  Producto,
  Venta,
  AlertaPanico,
  CuadreCaja,
  ToastNotification,
  RankingWeights,
  DEFAULT_RANKING_WEIGHTS,
  UpsellRule,
  DEFAULT_UPSELL_RULES,
  DEFAULT_PRODUCTOS_CATALOGO,
  Gasto,
  TarjetaRegalo,
  isTarjetaRegalo,
  Cliente
} from './types';

// Componentes ligeros críticos
import Login from './components/Login';
import { Logo } from './components/Logo';
import { PushToastContainer } from './components/PushToastContainer';
import { PoweredByBadge } from './components/PoweredByBadge';
import ErrorBoundary from './components/ErrorBoundary';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ThemeControls } from './components/ThemeControls';
import {
  ColorThemeId,
  DarkModePreference,
  applyThemeToDocument,
  getSavedColorTheme,
  getSavedDarkModePreference,
  hydrateThemePreferences,
  resolveEffectiveDarkMode,
  saveColorTheme,
  saveDarkModePreference
} from './utils/theme';

import { lazyWithRetry } from './utils/lazyWithRetry';

// Módulos pesados cargados bajo demanda (Code Splitting con precarga y reintento seguro)
const loadAdminDashboard = () => import('./components/AdminDashboard');
const AdminDashboard = lazyWithRetry(loadAdminDashboard);
const EmployeeWorkspace = lazyWithRetry(() => import('./components/EmployeeWorkspace'));
const RegistroClientePublico = lazyWithRetry(() => import('./components/RegistroClientePublico'));
const TarjetaFidelizacionDigital = lazyWithRetry(() => import('./components/TarjetaFidelizacionDigital'));

const PageLoadingFallback = ({ label = 'Cargando Coccole Fit...' }: { label?: string }) => (
  <div className="min-h-[60vh] w-full flex flex-col items-center justify-center gap-3 p-8 text-center">
    <div className="w-8 h-8 rounded-full border-3 border-[#4B9CD3] border-t-transparent animate-spin" />
    <p className="text-xs font-bold text-slate-500">{label}</p>
  </div>
);

// Iconos Lucide
import {
  User,
  RotateCw,
  Sparkles,
  TrendingUp,
  ClipboardList,
  Boxes,
  AlertTriangle,
  DollarSign,
  BarChart3,
  Wallet,
  Bell,
  BellOff
} from 'lucide-react';

import { getGlobalMetrics, formatMoney } from './utils/metrics';
import { useDevice } from './hooks/useDevice';
import { getColombiaIsoTimestamp, getColombiaTimeString } from './utils/dateColombia';
import {
  clearStoredSessionKeys,
  getCurrentSessionDayKey,
  getMsUntilNextMidnight,
  markSessionDateForToday,
  MIDNIGHT_LOGOUT_NOTICE_KEY,
  purgeSessionIfExpired,
  SESSION_DATE_KEY
} from './utils/sessionExpiration';
import { getInitialsAvatar } from './utils/avatar';
import { showErrorToast, showWarningToast, confirmDialog } from './utils/feedback';
import {
  MIN_PURCHASE_FOR_STICKER,
  calculateLoyaltyAfterSale,
  isSaleAnulada,
  reconcileCustomerStickersFromSales,
  saleBelongsToCliente,
  saleQualifiesForSticker
} from './utils/loyalty';

// Servicios de Supabase
import {
  getSupabaseClient,
  isSupabaseConfigured,
  fetchPublicStaffListFromSupabase,
  fetchProfilesFromSupabase,
  fetchSalesFromSupabase,
  fetchCustomersFromSupabase,
  fetchInventoryFromSupabase,
  fetchTimeEntriesFromSupabase,
  saveFichajeToSupabase,
  calcularHorasTurno,
  evaluarPuntualidadFichaje,
  deleteTimeEntryFromSupabase,
  insertSaleInSupabase,
  updateSaleInSupabase,
  upsertCustomerInSupabase,
  upsertInventoryInSupabase,
  deleteInventoryFromSupabase,
  upsertProfileInSupabase,
  actualizarPinEnSupabase,
  insertTimeEntryInSupabase,
  subscribeToRealtimeUpdates,
  fetchRankingWeightsFromSupabase,
  saveRankingWeightsToSupabase,
  fetchUpsellRulesFromSupabase,
  saveUpsellRulesToSupabase,
  fetchDailyTasksFromSupabase,
  insertDailyTaskInSupabase,
  updateDailyTaskStatusInSupabase,
  deleteDailyTaskFromSupabase,
  deleteAllDailyTasksFromSupabase,
  updateTaskOrdersInSupabase,
  guardarProgresoEnSupabase,
  fetchCampaignProductsFromSupabase,
  insertCampaignProductInSupabase,
  updateCampaignProductInSupabase,
  deleteCampaignProductFromSupabase,
  fetchAllAnnouncementsFromSupabase,
  insertAnnouncementInSupabase,
  updateAnnouncementInSupabase,
  deleteAnnouncementFromSupabase,
  fetchCatalogFromSupabase,
  upsertCatalogProductInSupabase,
  upsertCatalogProductsBatchInSupabase,
  deleteCatalogProductFromSupabase,
  fetchSchedulesFromSupabase,
  insertScheduleInSupabase,
  deleteScheduleFromSupabase,
  saveSchedulesBulkToSupabase,
  getLocalDateString,
  getBogotaDateDaysAgo,
  getBogotaFirstDayOfMonth,
  fetchGastosFromSupabase,
  insertGastoInSupabase,
  deleteGastoFromSupabase,
  fetchGiftCardsFromSupabase,
  insertGiftCardInSupabase,
  redeemGiftCardInSupabase,
  deleteGiftCardFromSupabase,
  upsertInventoryBatchInSupabase,
  endSupabaseStaffSession,
  fetchMensajesSugeridosHoyFromSupabase,
  MensajeSugerido,
  fetchIdeasMarketingFromSupabase,
  IdeaMarketing
} from './lib/supabaseClient';

// Módulo de Productividad en Tiempo Real
import {
  inicializarSesionProgresoEmpleadoSeguro,
  activarSuscripcionTiempoRealSegura
} from './lib/realtimeProductivityModule';


export type AdminTab = 'tareas' | 'productos' | 'calidad' | 'anuncios' | 'empleados' | 'inventario' | 'horarios' | 'gastos' | 'ventas' | 'tendencia' | 'financieros' | 'supabase' | 'escribir_hoy' | 'marketing';

const isAdminRole = (rol?: string | null): boolean => {
  const normalized = String(rol || '').trim().toLowerCase();
  return normalized === 'admin' || normalized === 'administrador';
};

export default function App() {
  const detectedDevice = useDevice();
  const [deviceOverride, setDeviceOverride] = useState<DeviceView | null>(null);
  const deviceView = deviceOverride || detectedDevice;
  const handleSetDeviceView = (view: DeviceView) => setDeviceOverride(view);

  // Tema de color (Magenta, Morado, Fucsia, Lila, Azul) y Modo Oscuro Automático
  const [colorTheme, setColorTheme] = useState<ColorThemeId>(() => getSavedColorTheme());
  const [darkModePreference, setDarkModePreference] = useState<DarkModePreference>(() =>
    getSavedDarkModePreference()
  );
  const [effectiveDark, setEffectiveDark] = useState<boolean>(() =>
    resolveEffectiveDarkMode(getSavedDarkModePreference())
  );
  const userEditedColorRef = useRef(false);
  const userEditedDarkRef = useRef(false);

  // Hidratar preferencias desde almacenamiento durable (IndexedDB / Cache Storage) al abrir la app
  useEffect(() => {
    let active = true;
    hydrateThemePreferences()
      .then(result => {
        if (!active) return;
        if (!userEditedColorRef.current && result.colorTheme) {
          setColorTheme(prev => (prev === result.colorTheme ? prev : result.colorTheme));
        }
        if (!userEditedDarkRef.current && result.darkModePreference) {
          setDarkModePreference(prev =>
            prev === result.darkModePreference ? prev : result.darkModePreference
          );
        }
      })
      .catch(() => {
        // Ignorar errores de hidratación silenciosamente
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const syncTheme = () => {
      const nextDark = resolveEffectiveDarkMode(darkModePreference);
      setEffectiveDark(nextDark);
      applyThemeToDocument(colorTheme, nextDark);
    };

    syncTheme();

    if (typeof window === 'undefined') return;

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    const handleMediaChange = () => {
      if (darkModePreference === 'auto') {
        syncTheme();
      }
    };

    if (mediaQuery) {
      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleMediaChange);
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(handleMediaChange);
      }
    }

    const handleVisibilityOrPageShow = () => {
      if (!document.hidden) {
        const persistedColor = getSavedColorTheme();
        const persistedDark = getSavedDarkModePreference();
        const nextDark = resolveEffectiveDarkMode(persistedDark);
        applyThemeToDocument(persistedColor, nextDark);
        setColorTheme(prev => (prev === persistedColor ? prev : persistedColor));
        setDarkModePreference(prev => (prev === persistedDark ? prev : persistedDark));
        setEffectiveDark(nextDark);
      }
    };

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === 'coccole_color_theme' || e.key === 'coccole_dark_mode' || e.key === null) {
        const persistedColor = getSavedColorTheme();
        const persistedDark = getSavedDarkModePreference();
        setColorTheme(prev => (prev === persistedColor ? prev : persistedColor));
        setDarkModePreference(prev => (prev === persistedDark ? prev : persistedDark));
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrPageShow);
    window.addEventListener('pageshow', handleVisibilityOrPageShow);
    window.addEventListener('storage', handleStorageSync);

    // En modo automático, reevaluar cada minuto para cambiar al anochecer (6 PM) o amanecer (6 AM)
    const intervalId =
      darkModePreference === 'auto' ? window.setInterval(syncTheme, 60_000) : null;

    return () => {
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === 'function') {
          mediaQuery.removeEventListener('change', handleMediaChange);
        } else if (typeof mediaQuery.removeListener === 'function') {
          mediaQuery.removeListener(handleMediaChange);
        }
      }
      document.removeEventListener('visibilitychange', handleVisibilityOrPageShow);
      window.removeEventListener('pageshow', handleVisibilityOrPageShow);
      window.removeEventListener('storage', handleStorageSync);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [colorTheme, darkModePreference]);

  const handleSelectColorTheme = (nextTheme: ColorThemeId) => {
    userEditedColorRef.current = true;
    saveColorTheme(nextTheme);
    applyThemeToDocument(nextTheme, effectiveDark);
    setColorTheme(nextTheme);
  };

  const handleChangeDarkModePreference = (nextPref: DarkModePreference) => {
    userEditedDarkRef.current = true;
    saveDarkModePreference(nextPref);
    const nextDark = resolveEffectiveDarkMode(nextPref);
    applyThemeToDocument(colorTheme, nextDark);
    setEffectiveDark(nextDark);
    setDarkModePreference(nextPref);
  };
 
  const [state, setState] = useState(() => {
    let initialCatalogo: Producto[] = DEFAULT_PRODUCTOS_CATALOGO;
    try {
      const saved = localStorage.getItem('coccole_productos_catalogo');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // initialCatalogo = parsed;
        }
      }
    } catch (e) {
      console.error('Error loading coccole_productos_catalogo:', e);
    }
    let initialGastos: Gasto[] = [];
    try {
      const savedGastos = localStorage.getItem('coccole_gastos');
      if (savedGastos) {
        const parsed = JSON.parse(savedGastos);
        if (Array.isArray(parsed)) initialGastos = parsed;
      }
    } catch (e) {}

    // Nunca persistir ni leer listas completas de clientes (PII) en localStorage
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.removeItem('coccole_clientes');
      }
    } catch {}
    const initialClientes: Cliente[] = [];

    return {
          usuarios: [],
          tareas: [],
          productos: [],
          ventas: [],
          fichajes: [],
          incidencias: [],
          anuncios: [],
          feedbacks: [],
          inventario: [],
          horarios: [],
          gastos: initialGastos,
          productosCatalogo: initialCatalogo,
          ventasRegistradas: [],
          alertasPanico: [],
          cuadresCaja: [],
          clientes: initialClientes
    };
  });
  
   // Ponderación del Ranking de Colaboradores
  const [rankingWeights, setRankingWeights] = useState<RankingWeights>(DEFAULT_RANKING_WEIGHTS);

   // Reglas de Venta Sugerida (Cross-selling)
  const [upsellRules, setUpsellRules] = useState<UpsellRule[]>(DEFAULT_UPSELL_RULES);

   // Helper para leer la sesión persistida de forma síncrona (evita mostrar perfil de trabajador mientras cargan los perfiles)
  const readStoredSession = (): { id: string; rol: 'admin' | 'empleado'; nombre: string } | null => {
    try {
      if (typeof window === 'undefined') return null;
      if (purgeSessionIfExpired()) return null;
      const sesionStr = localStorage.getItem('coccole_sesion');
      if (sesionStr) {
        const parsed = JSON.parse(sesionStr);
        if (parsed && (parsed.id || parsed.rol)) {
          const id = String(parsed.id || (parsed.rol === 'admin' ? 'usr-admin' : parsed.nombre || ''));
          const rol: 'admin' | 'empleado' =
            parsed.rol === 'admin' || id === 'usr-admin' || id.startsWith('usr-admin-')
              ? 'admin'
              : 'empleado';
          const nombre = String(parsed.nombre || (rol === 'admin' ? 'Administrador' : 'Colaborador'));
          return { id, rol, nombre };
        }
      }
      const winSes = (window as any).sesionActual;
      if (winSes && (winSes.id || winSes.rol)) {
        const id = String(winSes.id || (winSes.rol === 'admin' ? 'usr-admin' : winSes.nombre || ''));
        const rol: 'admin' | 'empleado' =
          winSes.rol === 'admin' || id === 'usr-admin' || id.startsWith('usr-admin-')
            ? 'admin'
            : 'empleado';
        const nombre = String(winSes.nombre || (rol === 'admin' ? 'Administrador' : 'Colaborador'));
        return { id, rol, nombre };
      }
    } catch (e) {}
    return null;
  };

  const [activeSession, setActiveSession] = useState<{ id: string; rol: 'admin' | 'empleado'; nombre: string } | null>(() => readStoredSession());

   // Rol activo (Admin o ID de un Empleado específico) con persistencia robusta
  const [activeUserRole, setActiveUserRole] = useState<string | null>(() => {
    try {
      if (typeof window !== 'undefined') {
        if (purgeSessionIfExpired()) return null;
        const savedRole = localStorage.getItem('coccole_active_user_role');
        if (savedRole) return savedRole;

        const stored = readStoredSession();
        if (stored?.id) return stored.id;
      }
    } catch (e) {}
    return null;
  });

  // Precargar el módulo AdminDashboard en segundo plano para abrirlo al instante
  useEffect(() => {
    if (!activeUserRole || activeSession?.rol === 'admin' || activeUserRole === 'usr-admin' || activeUserRole.startsWith('usr-admin-')) {
      loadAdminDashboard().catch(() => {});
    }
  }, [activeUserRole, activeSession?.rol]);
  
   // Filtro de tiempo compartido ('diario', 'semanal', 'mensual')
  const [filtroGeneral, setFiltroGeneral] = useState<'diario' | 'semanal' | 'mensual'>('diario');

   // Pestaña activa y pestañas abiertas del administrador (Multi-Tab Admin)
  const [openTabs, setOpenTabs] = useState<AdminTab[]>(['ventas']);
  const [activeTab, setActiveTab] = useState<AdminTab>('ventas');
  const [tarjetasRegalo, setTarjetasRegalo] = useState<TarjetaRegalo[]>([]);
  const [mensajesSugeridosHoy, setMensajesSugeridosHoy] = useState<MensajeSugerido[]>([]);
  const [cargandoMensajesHoy, setCargandoMensajesHoy] = useState<boolean>(false);
  const [errorMensajesHoy, setErrorMensajesHoy] = useState<string | null>(null);
  const [ideasMarketing, setIdeasMarketing] = useState<IdeaMarketing[]>([]);
  const [cargandoIdeasMarketing, setCargandoIdeasMarketing] = useState<boolean>(false);
  const [errorIdeasMarketing, setErrorIdeasMarketing] = useState<string | null>(null);

  const cargarMensajesSugeridosHoy = async () => {
    setCargandoMensajesHoy(true);
    setErrorMensajesHoy(null);
    const { data, error } = await fetchMensajesSugeridosHoyFromSupabase();
    setMensajesSugeridosHoy(data);
    setErrorMensajesHoy(error);
    setCargandoMensajesHoy(false);
  };

  const handleRemoveMensajeHoy = (id: string) => {
    setMensajesSugeridosHoy(prev => prev.filter(m => m.id !== id));
  };

  const cargarIdeasMarketing = async () => {
    setCargandoIdeasMarketing(true);
    setErrorIdeasMarketing(null);
    const { data, error } = await fetchIdeasMarketingFromSupabase();
    setIdeasMarketing(data);
    setErrorIdeasMarketing(error);
    setCargandoIdeasMarketing(false);
  };

  const handleUpdateIdeaMarketingEstado = (
    id: string,
    estado: 'aprobada' | 'publicada' | 'descartada',
    nota: string | null
  ) => {
    setIdeasMarketing(prev =>
      prev.map(idea =>
        idea.id === id
          ? {
              ...idea,
              estado,
              nota: nota !== null ? nota : idea.nota
            }
          : idea
      )
    );
  };

  const isActiveAdminSession = (() => {
    if (!activeUserRole) return false;
    const matched = state.usuarios.find(
      u =>
        u.id === activeUserRole ||
        (Boolean(activeUserRole) && u.nombre?.toLowerCase() === activeUserRole.toLowerCase())
    );
    if (matched) return isAdminRole(matched.rol);
    const ses = activeSession || (typeof window !== 'undefined' ? (window as any).sesionActual : null);
    return (
      activeUserRole === 'usr-admin' ||
      activeUserRole.startsWith('usr-admin-') ||
      isAdminRole(ses?.rol)
    );
  })();

  useEffect(() => {
    if (!isActiveAdminSession) {
      setMensajesSugeridosHoy([]);
      setErrorMensajesHoy(null);
      setIdeasMarketing([]);
      setErrorIdeasMarketing(null);
      return;
    }
    cargarMensajesSugeridosHoy();
    cargarIdeasMarketing();
  }, [isActiveAdminSession, activeUserRole]);

  const handleSelectTab = (tab: AdminTab) => {
    let targetTab = tab;
    if (tab === 'calidad' || tab === 'horarios') targetTab = 'empleados';
    if (tab === 'anuncios') targetTab = 'productos';
    if (tab === 'supabase') targetTab = 'tareas';
    if (targetTab === 'escribir_hoy') {
      if (!isActiveAdminSession) return;
      cargarMensajesSugeridosHoy();
    }
    if (targetTab === 'marketing') {
      if (!isActiveAdminSession) return;
      cargarIdeasMarketing();
    }
    if (!openTabs.includes(targetTab)) {
      setOpenTabs(prev => [...prev.filter(t => t !== 'calidad' && t !== 'anuncios' && t !== 'horarios' && t !== 'supabase'), targetTab]);
    }
    setActiveTab(targetTab);
  };

  const handleCloseTab = (tabToClose: AdminTab) => {
    setOpenTabs(prev => {
      const nextTabs = prev.filter(t => t !== tabToClose);
      if (nextTabs.length === 0) {
        setActiveTab('tareas');
        return ['tareas'];
      }
      if (activeTab === tabToClose) {
        const idx = prev.indexOf(tabToClose);
        const fallback = nextTabs[idx] || nextTabs[idx - 1] || nextTabs[0];
        setActiveTab(fallback);
      }
      return nextTabs;
    });
  };

  const handleRequestPinResetNotification = (empId: string, empNombre: string, nota?: string) => {
    const inc: Incidencia = {
      id: `inc-pin-${Date.now()}`,
      usuario_id: empId,
      tipo: 'equipo',
      titulo: `Solicitud de Restablecimiento de PIN: ${empNombre}`,
      descripcion: nota ? `El colaborador ${empNombre} solicita apoyo para restablecer su PIN. Comentario: ${nota}` : `El colaborador ${empNombre} solicita apoyo al Administrador para consultar o restablecer su PIN de 4 dígitos.`,
      fecha: getLocalDateString(),
      estado: 'Pendiente'
    };
    setState(prev => ({
      ...prev,
          incidencias: [inc, ...prev.incidencias]
    }));
    pushNotification(`Solicitud de restablecimiento de PIN enviada para ${empNombre}.`, 'info');
  };

  const handleUpdateUserPin = async (userId: string, newPin: string, adminPin?: string): Promise<boolean> => {
    const pinLimpio = String(newPin || '').trim();

    if (isSupabaseConfigured()) {
      const success = await actualizarPinEnSupabase(userId, pinLimpio, adminPin);
      if (!success) {
        pushNotification("No se pudo actualizar el PIN en el servidor. Intenta de nuevo.", "alert");
        return false;
      }

       // Fuerza re-consulta para asegurar que el estado global lea la información recién guardada en Supabase
      const supaProfiles = await fetchProfilesFromSupabase();
      if (supaProfiles && supaProfiles.length > 0) {
        setState(prev => ({
          ...prev,
          usuarios: supaProfiles
        }));
      }
      return true;
    } else {
      // Sin Supabase configurado, actualizar estado local
      setState(prev => ({
        ...prev,
        usuarios: prev.usuarios.map(u => (u.id === userId ? { ...u, pin: pinLimpio } : u))
      }));
      return true;
    }
  };
  
   // Cargar ponderaciones de ranking y reglas de upsell al montar y tras autenticación
  useEffect(() => {
    if (!isSupabaseConfigured() || !activeUserRole) return;
    fetchRankingWeightsFromSupabase().then(weights => {
      if (weights) setRankingWeights(weights);
    });
    fetchUpsellRulesFromSupabase().then(rules => {
      if (rules && rules.length > 0) setUpsellRules(rules);
    });
  }, [activeUserRole]);

   // Handler para guardar ponderación de ranking
  const handleUpdateRankingWeights = async (newWeights: RankingWeights) => {
    setRankingWeights(newWeights);
    await saveRankingWeightsToSupabase(newWeights);
    pushNotification('Ponderación del ranking guardada y recalculada exitosamente.', 'success');
  };

   // Handler para guardar reglas de venta sugerida
  const handleUpdateUpsellRules = async (newRules: UpsellRule[]) => {
    setUpsellRules(newRules);
    await saveUpsellRulesToSupabase(newRules);
    pushNotification('Reglas de venta sugerida actualizadas exitosamente.', 'success');
  };

   // Estado para Sincronización Manual de Datos
  const [isSyncing, setIsSyncing] = useState(false);

   // Función de Sincronización Manual y Recarga de Datos Silenciosa (Fetch In-Memory)
  const cargarDatosSilencioso = async () => {
    if (isSyncing) return;
    setIsSyncing(true);

    try {
       // Función de Recarga Silenciosa (Fetch In-Memory) de lectura de datos completa
      const [supaTasks, supaSales, supaInventory, supaProfiles, supaWeights, supaUpsell, supaCampaignProds, supaAnnouncements, supaCatalog, supaTimeEntries, supaSchedules, supaGastos, supaGiftCards, supaCustomers] = await Promise.all([
        fetchDailyTasksFromSupabase(),
        fetchSalesFromSupabase(),
        fetchInventoryFromSupabase(),
        fetchProfilesFromSupabase(),
        fetchRankingWeightsFromSupabase(),
        fetchUpsellRulesFromSupabase(),
        fetchCampaignProductsFromSupabase(),
        fetchAllAnnouncementsFromSupabase(),
        fetchCatalogFromSupabase(),
        fetchTimeEntriesFromSupabase(),
        fetchSchedulesFromSupabase(),
        fetchGastosFromSupabase(),
        fetchGiftCardsFromSupabase(),
        fetchCustomersFromSupabase()
      ]);

      setState(prev => {
         // Preservación Estricta de la Sesión Activa mediante combinación selectiva de perfiles
        let updatedUsuarios = [...prev.usuarios];
        if (supaProfiles && supaProfiles.length > 0) {
          supaProfiles.forEach(supaU => {
            const idx = updatedUsuarios.findIndex(u => u.id === supaU.id);
            if (idx !== -1) {
              updatedUsuarios[idx] = { ...updatedUsuarios[idx], ...supaU };
            } else {
              updatedUsuarios.push(supaU);
            }
          });
        }

        if (supaCatalog && supaCatalog.length > 0) {
          try {
            localStorage.setItem('coccole_productos_catalogo', JSON.stringify(supaCatalog));
          } catch (e) {}
        }

        let consolidatedClientes = supaCustomers && supaCustomers.length > 0 ? [...supaCustomers] : [...(prev.clientes || [])];
        if (supaSales && supaSales.length > 0) {
          supaSales.forEach(s => {
            if (s.cliente_telefono && !isSaleAnulada(s)) {
              const cleanPhone = s.cliente_telefono.trim();
              const cleanDigits = cleanPhone.replace(/\D/g, '');
              const foundIdx = consolidatedClientes.findIndex(c => 
                (c.telefono && c.telefono.replace(/\D/g, '') === cleanDigits) || c.telefono === cleanPhone
              );
              if (foundIdx === -1 && s.cliente_nombre) {
                const initialStickers = saleQualifiesForSticker(s.total, s.fecha, s.estado) ? 2 : 1;
                const newC: Cliente = {
                  id: s.cliente_id || `cli-${cleanDigits || Date.now()}`,
                  nombre: s.cliente_nombre,
                  telefono: cleanPhone,
                  fecha_registro: s.fecha || getLocalDateString(),
                  total_compras_monto: Number(s.total || 0),
                  total_compras_count: 1,
                  visitas_acumuladas: initialStickers,
                  stickers_count: initialStickers,
                  ultima_fecha_compra: s.fecha || getLocalDateString()
                };
                consolidatedClientes.push(newC);
                upsertCustomerInSupabase(newC);
              }
            }
          });

          // Reconciliar sellos de clientes que tengan ventas anuladas con sellos remanentes
          consolidatedClientes = consolidatedClientes.map(cli => {
            const { cliente: reconciled, changed } = reconcileCustomerStickersFromSales(cli, supaSales);
            if (changed) {
              upsertCustomerInSupabase(reconciled);
            }
            return reconciled;
          });
        }

        // Los clientes se mantienen únicamente en memoria y Supabase (sin localStorage PII)

        return {
          ...prev,
          usuarios: updatedUsuarios,
          tareas: supaTasks && supaTasks.length > 0 ? supaTasks : prev.tareas,
          ventasRegistradas: supaSales && supaSales.length > 0 ? supaSales : prev.ventasRegistradas,
          clientes: consolidatedClientes.length > 0 ? consolidatedClientes : prev.clientes,
          inventario: supaInventory !== null ? supaInventory : prev.inventario,
          productos: supaCampaignProds && supaCampaignProds.length > 0 ? supaCampaignProds : prev.productos,
          anuncios: supaAnnouncements !== null ? supaAnnouncements : prev.anuncios,
          productosCatalogo: supaCatalog && supaCatalog.length > 0 ? supaCatalog : prev.productosCatalogo,
          horarios: supaSchedules && supaSchedules.length > 0 ? supaSchedules : prev.horarios,
          gastos: supaGastos !== null ? supaGastos : prev.gastos,
          tarjetasRegalo: supaGiftCards ? supaGiftCards : [],
          fichajes: supaTimeEntries && supaTimeEntries.length > 0 ? supaTimeEntries.map((f: any) => {
            const cleanFecha = (f.fecha && /^\d{4}-\d{2}-\d{2}$/.test(String(f.fecha).trim()))
              ? String(f.fecha).trim()
              : (f.clock_in ? getLocalDateString(f.clock_in) : (f.created_at ? getLocalDateString(f.created_at) : getLocalDateString()));
            return {
          // id: f.id,
          // usuario_id: f.usuario_id || f.empleado_id,
          // fecha: cleanFecha,
          // hora_entrada: f.hora_entrada,
          // hora_salida: f.hora_salida,
          // puntual: f.puntual !== undefined ? f.puntual : true,
          // activo: !f.hora_salida
            };
          }) : prev.fichajes
        };
      });

      if (supaWeights) {
        setRankingWeights(supaWeights);
      }
      if (supaUpsell && supaUpsell.length > 0) {
        setUpsellRules(supaUpsell);
      }
      if (supaGiftCards) {
        setTarjetasRegalo(supaGiftCards);
      }

       // Notificación Toast discreta de éxito

      pushNotification('Datos actualizados', 'success');
    } catch (err) {
      console.error('Error al sincronizar datos con Supabase:', err);

      pushNotification('Error de conexión al sincronizar datos.', 'alert');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncData = async () => {
    await cargarDatosSilencioso();
  };

  
   // Registro de notificaciones/logs flotantes para feedback inmediato
  const [notifications, setNotifications] = useState<Array<{ id: string; text: string; time: string; type: 'success' | 'alert' | 'info' }>>([
    { id: '1', text: 'Bienvenido a Coccole Fit Ops. Datos de prueba inicializados.', time: 'Hace un momento', type: 'info' },
    { id: '2', text: 'Diego Torres registró asistencia puntual hoy.', time: 'Hace 5 min', type: 'success' }
  ]);

   // Sistema de notificaciones push flotantes
  const [activeToasts, setActiveToasts] = useState<ToastNotification[]>([]);

  // Effect para lista mínima pública de colaboradores en login (sin descargar profiles completos ni datos sensibles)
  useEffect(() => {
    if (!isSupabaseConfigured() || activeUserRole) return;
    let cancelled = false;
    fetchPublicStaffListFromSupabase().then((publicStaff) => {
      if (!cancelled && publicStaff && publicStaff.length > 0) {
        setState((prev) => ({
          ...prev,
          usuarios: publicStaff
        }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeUserRole]);

  // Effect para Sincronización Inicial con Supabase y Realtime Channel (se ejecuta al iniciar sesión o recargar autenticado)
  useEffect(() => {
    if (!isSupabaseConfigured() || !activeUserRole) return;
    let isCancelled = false;

    async function syncFromSupabase() {
      try {
        const [supaTasks, supaProfiles, supaSales, supaCustomers, supaInventory, supaTimeEntries, supaCampaignProds, supaAnnouncements, supaCatalog, supaSchedules, supaGastos, supaGiftCards] = await Promise.all([
          fetchDailyTasksFromSupabase(),
          fetchProfilesFromSupabase(),
          fetchSalesFromSupabase(),
          fetchCustomersFromSupabase(),
          fetchInventoryFromSupabase(),
          fetchTimeEntriesFromSupabase(),
          fetchCampaignProductsFromSupabase(),
          fetchAllAnnouncementsFromSupabase(),
          fetchCatalogFromSupabase(),
          fetchSchedulesFromSupabase(),
          fetchGastosFromSupabase(),
          fetchGiftCardsFromSupabase()
        ]);

        if (supaCatalog && supaCatalog.length > 0) {
          try {
            localStorage.setItem('coccole_productos_catalogo', JSON.stringify(supaCatalog));
          } catch (e) {}
        }

        let consolidatedClientes = supaCustomers && supaCustomers.length > 0 ? [...supaCustomers] : [];
        if (supaSales && supaSales.length > 0) {
          supaSales.forEach(s => {
            if (s.cliente_telefono && !isSaleAnulada(s)) {
              const cleanPhone = s.cliente_telefono.trim();
              const cleanDigits = cleanPhone.replace(/\D/g, '');
              const foundIdx = consolidatedClientes.findIndex(c => 
                (c.telefono && c.telefono.replace(/\D/g, '') === cleanDigits) || c.telefono === cleanPhone
              );
              if (foundIdx === -1 && s.cliente_nombre) {
                const initialStickers = saleQualifiesForSticker(s.total, s.fecha, s.estado) ? 2 : 1;
                const newC: Cliente = {
                  id: s.cliente_id || `cli-${cleanDigits || Date.now()}`,
                  nombre: s.cliente_nombre,
                  telefono: cleanPhone,
                  fecha_registro: s.fecha || getLocalDateString(),
                  total_compras_monto: Number(s.total || 0),
                  total_compras_count: 1,
                  visitas_acumuladas: initialStickers,
                  stickers_count: initialStickers,
                  ultima_fecha_compra: s.fecha || getLocalDateString()
                };
                consolidatedClientes.push(newC);
                upsertCustomerInSupabase(newC);
              }
            }
          });

          // Reconciliar sellos de clientes que tengan ventas anuladas con sellos remanentes
          consolidatedClientes = consolidatedClientes.map(cli => {
            const { cliente: reconciled, changed } = reconcileCustomerStickersFromSales(cli, supaSales);
            if (changed) {
              upsertCustomerInSupabase(reconciled);
            }
            return reconciled;
          });
        }

        if (isCancelled) return;
        setState(prev => ({
          ...prev,
          tareas: supaTasks && supaTasks.length > 0 ? supaTasks : prev.tareas,
          usuarios: supaProfiles && supaProfiles.length > 0 ? supaProfiles : prev.usuarios,
          ventasRegistradas: supaSales && supaSales.length > 0 ? supaSales : prev.ventasRegistradas,
          clientes: consolidatedClientes.length > 0 ? consolidatedClientes : prev.clientes,
          inventario: supaInventory !== null ? supaInventory : prev.inventario,
          productos: supaCampaignProds && supaCampaignProds.length > 0 ? supaCampaignProds : prev.productos,
          anuncios: supaAnnouncements !== null ? supaAnnouncements : prev.anuncios,
          productosCatalogo: supaCatalog && supaCatalog.length > 0 ? supaCatalog : prev.productosCatalogo,
          horarios: supaSchedules && supaSchedules.length > 0 ? supaSchedules : prev.horarios,
          gastos: supaGastos !== null ? supaGastos : prev.gastos,
          tarjetasRegalo: supaGiftCards ? supaGiftCards : [],
          cuadresCaja: (() => {
            const fromSupa: CuadreCaja[] = (supaTimeEntries || [])
              .filter((f: any) => String(f.id || '').startsWith('cuadre-') || f.desglose_caja?.tipo === 'cuadre_caja')
              .map((f: any) => {
                const dc = f.desglose_caja || {};
                const efEsp = Number(dc.efectivo_esperado ?? dc.cash_expected ?? 0);
                const efCont = Number(dc.efectivo_contado ?? dc.cash_counted ?? 0);
                const tarEsp = Number(dc.tarjeta_esperado ?? 0);
                const trEsp = Number(dc.transferencia_esperado ?? 0);
                const rapEsp = Number(dc.rappi_esperado ?? 0);
                const regEsp = Number(dc.tarjeta_regalo_esperado ?? 0);
                return {
                  id: String(f.id),
                  empleado_id: f.empleado_id || f.usuario_id,
                  empleado_nombre: f.empleado_nombre || 'Colaborador',
                  usuario_id: f.usuario_id || f.empleado_id,
                  usuario_nombre: f.empleado_nombre || 'Colaborador',
                  fecha: f.fecha || getLocalDateString(),
                  hora: dc.hora_cierre || f.hora_salida || f.hora_entrada || '',
                  hora_cierre: dc.hora_cierre || f.hora_salida || f.hora_entrada || '',
                  total_ventas_dia: Number(dc.total_ventas_dia || (efEsp + tarEsp + trEsp + rapEsp + regEsp)),
                  efectivo_esperado: efEsp,
                  efectivo_contado: efCont,
                  tarjeta_esperado: tarEsp,
                  transferencia_esperado: trEsp,
                  rappi_esperado: rapEsp,
                  tarjeta_regalo_esperado: regEsp,
                  diferencia_total: dc.diferencia_total !== undefined ? Number(dc.diferencia_total) : (efCont - efEsp),
                  observaciones: dc.observaciones || f.incidencias || ''
                };
              });
            if (fromSupa.length === 0) return prev.cuadresCaja;
            const existingIds = new Set(fromSupa.map(c => c.id));
            const localOnly = (prev.cuadresCaja || []).filter(c => !existingIds.has(c.id));
            return [...fromSupa, ...localOnly];
          })(),
          fichajes: supaTimeEntries && supaTimeEntries.length > 0 ? supaTimeEntries.map((f: any) => {
            const cleanFecha = (f.fecha && /^\d{4}-\d{2}-\d{2}$/.test(String(f.fecha).trim()))
              ? String(f.fecha).trim()
              : (f.clock_in ? getLocalDateString(f.clock_in) : (f.created_at ? getLocalDateString(f.created_at) : getLocalDateString()));
            return {
          // id: f.id,
          // usuario_id: f.usuario_id || f.empleado_id,
          // fecha: cleanFecha,
          // hora_entrada: f.hora_entrada,
          // hora_salida: f.hora_salida,
          // puntual: f.puntual !== undefined ? f.puntual : true,
          // activo: !f.hora_salida
            };
          }) : prev.fichajes
        }));

        if (supaGiftCards) {
          setTarjetasRegalo(supaGiftCards);
        }
      } catch (e) {
        console.warn('Error sincronizando con Supabase:', e);
      }
    }

    syncFromSupabase();

     // Suscripción Realtime en tablas sales, inventory, campaign_products, announcements, products_catalog, time_entries y schedules
    const unsubscribe = subscribeToRealtimeUpdates(
      async () => {
        const [sales, cust] = await Promise.all([
          fetchSalesFromSupabase(),
          fetchCustomersFromSupabase()
        ]);
        if (sales) {
          setState(prev => ({
            ...prev,
            ventasRegistradas: sales,
            clientes: (cust && cust.length > 0) ? cust : prev.clientes
          }));
        }
      },
      async () => {
        const inv = await fetchInventoryFromSupabase();
        if (inv !== null) {
          setState(prev => ({ ...prev, inventario: inv }));
        }
      },
      async () => {
        const campaignProds = await fetchCampaignProductsFromSupabase();
        if (campaignProds && campaignProds.length > 0) {
          setState(prev => ({ ...prev, productos: campaignProds }));
        }
      },
      async () => {
        const announcements = await fetchAllAnnouncementsFromSupabase();
        if (announcements) {
          setState(prev => ({ ...prev, anuncios: announcements }));
        }
      },
      async () => {
        const freshCatalog = await fetchCatalogFromSupabase();
        if (freshCatalog && freshCatalog.length > 0) {
          setState(prev => ({ ...prev, productosCatalogo: freshCatalog }));
          try {
            localStorage.setItem('coccole_productos_catalogo', JSON.stringify(freshCatalog));
          } catch (e) {}
        }
      },
      async () => {
        const timeEntries = await fetchTimeEntriesFromSupabase();
        if (timeEntries && timeEntries.length > 0) {
          setState(prev => {
            const fromSupa: CuadreCaja[] = (timeEntries || [])
              .filter((f: any) => String(f.id || '').startsWith('cuadre-') || f.desglose_caja?.tipo === 'cuadre_caja')
              .map((f: any) => {
                const dc = f.desglose_caja || {};
                const efEsp = Number(dc.efectivo_esperado ?? dc.cash_expected ?? 0);
                const efCont = Number(dc.efectivo_contado ?? dc.cash_counted ?? 0);
                const tarEsp = Number(dc.tarjeta_esperado ?? 0);
                const trEsp = Number(dc.transferencia_esperado ?? 0);
                const rapEsp = Number(dc.rappi_esperado ?? 0);
                const regEsp = Number(dc.tarjeta_regalo_esperado ?? 0);
                return {
                  id: String(f.id),
                  empleado_id: f.empleado_id || f.usuario_id,
                  empleado_nombre: f.empleado_nombre || 'Colaborador',
                  usuario_id: f.usuario_id || f.empleado_id,
                  usuario_nombre: f.empleado_nombre || 'Colaborador',
                  fecha: f.fecha || getLocalDateString(),
                  hora: dc.hora_cierre || f.hora_salida || f.hora_entrada || '',
                  hora_cierre: dc.hora_cierre || f.hora_salida || f.hora_entrada || '',
                  total_ventas_dia: Number(dc.total_ventas_dia || (efEsp + tarEsp + trEsp + rapEsp + regEsp)),
                  efectivo_esperado: efEsp,
                  efectivo_contado: efCont,
                  tarjeta_esperado: tarEsp,
                  transferencia_esperado: trEsp,
                  rappi_esperado: rapEsp,
                  tarjeta_regalo_esperado: regEsp,
                  diferencia_total: dc.diferencia_total !== undefined ? Number(dc.diferencia_total) : (efCont - efEsp),
                  observaciones: dc.observaciones || f.incidencias || ''
                };
              });
            const existingIds = new Set(fromSupa.map(c => c.id));
            const localOnly = (prev.cuadresCaja || []).filter(c => !existingIds.has(c.id));

            return {
              ...prev,
              cuadresCaja: fromSupa.length > 0 ? [...fromSupa, ...localOnly] : prev.cuadresCaja,
              fichajes: timeEntries.map((f: any) => {
                const cleanFecha = (f.fecha && /^\d{4}-\d{2}-\d{2}$/.test(String(f.fecha).trim()))
                  ? String(f.fecha).trim()
                  : (f.clock_in ? getLocalDateString(f.clock_in) : (f.created_at ? getLocalDateString(f.created_at) : getLocalDateString()));
                return {
            // id: f.id,
            // usuario_id: f.usuario_id || f.empleado_id,
            // fecha: cleanFecha,
            // hora_entrada: f.hora_entrada,
            // hora_salida: f.hora_salida,
            // puntual: f.puntual !== undefined ? f.puntual : true,
            // activo: !f.hora_salida
                };
              })
            };
          });
        }
      },
      async () => {
        const freshSchedules = await fetchSchedulesFromSupabase();
        if (freshSchedules !== undefined && freshSchedules !== null) {
          setState(prev => ({
            ...prev,
          horarios: freshSchedules
          }));
        }
      },
      async () => {
        const freshGastos = await fetchGastosFromSupabase();
        const freshCards = await fetchGiftCardsFromSupabase();
        if (freshCards && freshCards.length > 0) setTarjetasRegalo(freshCards);
        if (freshGastos !== undefined && freshGastos !== null) {
          setState(prev => ({
            ...prev,
          gastos: freshGastos
          }));
        }
      }
    );

    return () => {
      isCancelled = true;
      if (typeof unsubscribe === 'function') {
        try {
          unsubscribe();
        } catch (e) {}
      }
    };
  }, [activeUserRole]);

  const triggerPushToast = (toastData: Omit<ToastNotification, 'id' | 'horaStr'>) => {
    const id = `push-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date();
    const horaStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    const newToast: ToastNotification = {
      ...toastData,
      id,
      horaStr
    };

    setActiveToasts(prev => [newToast, ...prev]);

     // Permanecer visible durante 4.5 segundos
    setTimeout(() => {
      setActiveToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const handleDismissToast = (id: string) => {
    setActiveToasts(prev => prev.filter(t => t.id !== id));
  };

   // --- ALERTA SONORA DE PÁNICO CONFIGURABLE ---
  const [soundEnabled, setSoundEnabled] = useState(true);

  const playPanicSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      // oscillator.connect(gainNode);
      // gainNode.connect(audioCtx.destination);
      
      // oscillator.type = 'sine';
      // oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);  A5 alert tone
      // gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      
      // oscillator.start();
      // oscillator.stop(audioCtx.currentTime + 0.35);
    } catch (e) {
      console.error('Audio Context not allowed or failed:', e);
    }
  };

  useEffect(() => {
    const activeAlerts = state.alertasPanico?.filter(a => !a.atendida) || [];
    const isAdminSession =
      activeSession?.rol === 'admin' ||
      activeUserRole === 'usr-admin' ||
      Boolean(activeUserRole?.startsWith('usr-admin-'));
    if (activeAlerts.length > 0 && soundEnabled && isAdminSession) {
       // play immediately
      // playPanicSound();
      const interval = setInterval(() => {
        // playPanicSound();
      }, 3500);
      return () => clearInterval(interval);
    }
  }, [state.alertasPanico, soundEnabled, activeUserRole, activeSession?.rol]);


   // Sincronizar activeUserRole y coccole_sesion con localStorage sin degradar nunca un rol admin mientras cargan perfiles
  useEffect(() => {
    if (activeUserRole) {
      try {
        localStorage.setItem('coccole_active_user_role', activeUserRole);
        const existingDate = localStorage.getItem(SESSION_DATE_KEY) || getCurrentSessionDayKey();
        localStorage.setItem(SESSION_DATE_KEY, existingDate);
        const user = state.usuarios.find(u => u.id === activeUserRole);
        const stored = readStoredSession();
        const preservedRol: 'admin' | 'empleado' =
          user
            ? (user.rol === 'admin' ? 'admin' : 'empleado')
            : (activeSession?.id === activeUserRole && activeSession.rol)
              ? activeSession.rol
              : (stored?.id === activeUserRole && stored.rol)
                ? stored.rol
                : (activeUserRole === 'usr-admin' || activeUserRole.startsWith('usr-admin-') ? 'admin' : 'empleado');
        const nombre =
          user?.nombre ||
          (activeSession?.id === activeUserRole ? activeSession.nombre : undefined) ||
          (stored?.id === activeUserRole ? stored.nombre : undefined) ||
          (preservedRol === 'admin' ? 'Administrador' : 'Colaborador');
        const sesion = { rol: preservedRol, nombre, id: activeUserRole, sessionDate: existingDate };
        localStorage.setItem('coccole_sesion', JSON.stringify(sesion));
        (window as any).sesionActual = sesion;
        setActiveSession(prev =>
          prev && prev.id === sesion.id && prev.rol === sesion.rol && prev.nombre === sesion.nombre
            ? prev
            : { id: sesion.id, rol: sesion.rol, nombre: sesion.nombre }
        );
      } catch (e) {}
    } else {
      try {
        clearStoredSessionKeys();
        setActiveSession(null);
      } catch (e) {}
    }
  }, [activeUserRole, state.usuarios]);

   // Cierre de sesión automático diario a las 12:00 a. m. (hora Colombia)
  useEffect(() => {
    if (!activeUserRole) return;

    const executeMidnightLogout = () => {
      clearStoredSessionKeys();
      try {
        window.sessionStorage?.setItem(
          MIDNIGHT_LOGOUT_NOTICE_KEY,
          'Tu sesión se cerró automáticamente a las 12:00 a. m. Vuelve a ingresar para continuar.'
        );
      } catch {}
      try {
        endSupabaseStaffSession().catch(() => {});
      } catch {}
      setActiveSession(null);
      setActiveUserRole(null);
    };

    const checkIfExpired = () => {
      if (purgeSessionIfExpired()) {
        executeMidnightLogout();
      }
    };

    // Verificación inmediata al montar
    checkIfExpired();

    // Temporizador exacto hasta las 12:00 a. m.
    const msUntilMidnight = getMsUntilNextMidnight();
    const midnightTimer = window.setTimeout(() => {
      executeMidnightLogout();
    }, msUntilMidnight);

    // Respaldo periódico cada 30s + verificación al volver de reposo o cambiar de pestaña
    const periodicCheck = window.setInterval(checkIfExpired, 30_000);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkIfExpired();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', checkIfExpired);
    window.addEventListener('pageshow', checkIfExpired);

    return () => {
      window.clearTimeout(midnightTimer);
      window.clearInterval(periodicCheck);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', checkIfExpired);
      window.removeEventListener('pageshow', checkIfExpired);
    };
  }, [activeUserRole]);

   // Cargar tareas actualizadas de Supabase al cambiar de rol/usuario
  useEffect(() => {
    if (!activeUserRole || !isSupabaseConfigured()) return;
    
    async function loadFreshTasks() {
      try {
        const supaTasks = await fetchDailyTasksFromSupabase(getLocalDateString());
        if (supaTasks) {
          setState(prev => ({
            ...prev,
          tareas: supaTasks
          }));
        }
      } catch (err) {
        console.error("Error al cargar tareas diarias desde Supabase en transición de rol:", err);
      }
    }
    
    // loadFreshTasks();
  }, [activeUserRole]);

   // Sincronizar cambios de sesión entre pestañas sin loops ni deslogueos automáticos
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'coccole_sesion' || e.key === 'coccole_active_user_role') {
        try {
          const savedRole = localStorage.getItem('coccole_active_user_role');
          const stored = readStoredSession();
          if (stored) {
            setActiveSession(stored);
          }
          if (savedRole && savedRole !== activeUserRole) {
            setActiveUserRole(savedRole);
          } else if (!savedRole && !localStorage.getItem('coccole_sesion') && activeUserRole !== null) {
            setActiveSession(null);
            setActiveUserRole(null);
          }
        } catch (err) {}
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [activeUserRole]);

   // Agregar una notificación al feed
  const pushNotification = (text: string, type: 'success' | 'alert' | 'info' = 'info') => {
    const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const newNotif = {
          // id: uniqueId,
      // text,
          // time: 'Hace un instante',
      type
    };
    setNotifications(prev => [newNotif, ...prev.slice(0, 4)]);
  };

  const handleCreateAdmin = (adminData: { nombre: string; email: string; password: string; clave_maestra: string }) => {
    const newAdminId = `usr-admin-${Date.now()}`;
    const newAdmin: Usuario = {
      id: newAdminId,
      nombre: adminData.nombre,
      rol: 'admin',
      email: adminData.email,
      password: adminData.password,
      clave_maestra: adminData.clave_maestra,
      foto_avatar: getInitialsAvatar(adminData.nombre)
    };

    setState(prev => ({
      ...prev,
          usuarios: [newAdmin, ...prev.usuarios]
    }));

    pushNotification(`Cuenta de Administrador Master "${newAdmin.nombre}" creada con éxito.`, 'success');
    return newAdminId;
  };

  const handleLoginSuccess = (userId: string, authenticatedUser?: Usuario) => {
    const stored = readStoredSession();
    const resolvedRol: 'admin' | 'empleado' =
      authenticatedUser?.rol === 'admin' ||
      stored?.rol === 'admin' ||
      userId === 'usr-admin' ||
      userId.startsWith('usr-admin-')
        ? 'admin'
        : 'empleado';
    const resolvedNombre =
      authenticatedUser?.nombre ||
      stored?.nombre ||
      (resolvedRol === 'admin' ? 'Administrador' : 'Colaborador');
    const resolvedUser: Usuario = authenticatedUser || {
      id: userId,
      nombre: resolvedNombre,
      rol: resolvedRol,
      email: resolvedRol === 'admin' ? 'admin@coccolefit.com' : '',
      pin: ''
    };
    const sessionDate = markSessionDateForToday();
    const nextSession = { id: userId, rol: resolvedRol, nombre: resolvedNombre };

    try {
      localStorage.setItem('coccole_sesion', JSON.stringify({ ...nextSession, sessionDate }));
      localStorage.setItem('coccole_active_user_role', userId);
      (window as any).sesionActual = { ...nextSession, sessionDate };
    } catch (e) {}

    setActiveSession(nextSession);
    setState(prev => {
      const exists = prev.usuarios.some(u => u.id === resolvedUser.id);
      return {
        ...prev,
        usuarios: exists
          ? prev.usuarios.map(u => (u.id === resolvedUser.id ? { ...u, ...resolvedUser } : u))
          : [...prev.usuarios, resolvedUser]
      };
    });
    setActiveUserRole(userId);
  };

  // Detección de rutas públicas para Registro de Cliente (/registro-cliente) y Tarjeta Digital Wallet (/tarjeta/:id)
  const extractTarjetaClienteId = (): string | null => {
    if (typeof window === 'undefined') return null;
    const path = window.location.pathname || '';
    const hash = window.location.hash || '';
    const searchParams = new URLSearchParams(window.location.search || '');

    const pathMatch = path.match(/\/tarjeta\/([^/?#]+)/i);
    if (pathMatch && pathMatch[1]) return decodeURIComponent(pathMatch[1]);

    const hashMatch = hash.match(/\/tarjeta\/([^/?#]+)/i);
    if (hashMatch && hashMatch[1]) return decodeURIComponent(hashMatch[1]);

    if (searchParams.get('view') === 'tarjeta' && searchParams.get('id')) {
      return searchParams.get('id');
    }
    return null;
  };

  const [tarjetaClienteId, setTarjetaClienteId] = useState<string | null>(() => extractTarjetaClienteId());

  const [isRegistroClienteRoute, setIsRegistroClienteRoute] = useState(() => {
    if (typeof window === 'undefined') return false;
    const path = (window.location.pathname || '').toLowerCase();
    const hash = (window.location.hash || '').toLowerCase();
    const search = (window.location.search || '').toLowerCase();
    return path.includes('registro-cliente') || hash.includes('registro-cliente') || search.includes('registro-cliente');
  });

  useEffect(() => {
    const handleLocationChange = () => {
      if (typeof window === 'undefined') return;
      setTarjetaClienteId(extractTarjetaClienteId());
      const path = (window.location.pathname || '').toLowerCase();
      const hash = (window.location.hash || '').toLowerCase();
      const search = (window.location.search || '').toLowerCase();
      setIsRegistroClienteRoute(path.includes('registro-cliente') || hash.includes('registro-cliente') || search.includes('registro-cliente'));
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  if (tarjetaClienteId) {
    return (
      <ErrorBoundary moduleName="Tarjeta de Fidelización">
        <Suspense fallback={<PageLoadingFallback label="Cargando tarjeta de fidelización..." />}>
          <TarjetaFidelizacionDigital
            clienteId={tarjetaClienteId}
            onCambiarCuenta={() => {
              try {
                localStorage.removeItem('coccole_cliente_wallet');
                window.history.pushState({}, '', '/registro-cliente');
              } catch (e) {}
              setTarjetaClienteId(null);
              setIsRegistroClienteRoute(true);
            }}
          />
        </Suspense>
        <PoweredByBadge />
      </ErrorBoundary>
    );
  }

  if (isRegistroClienteRoute) {
    return (
      <ErrorBoundary moduleName="Registro de Cliente">
        <Suspense fallback={<PageLoadingFallback label="Cargando registro de fidelización..." />}>
          <RegistroClientePublico />
        </Suspense>
        <PoweredByBadge />
      </ErrorBoundary>
    );
  }

   // Si no hay usuario activo, mostramos el login
  if (!activeUserRole) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-3 sm:p-6 antialiased relative">
        <div className="fixed top-3 right-3 z-40 flex items-center gap-1.5">
          <ThemeControls
            colorTheme={colorTheme}
            onSelectColorTheme={handleSelectColorTheme}
            darkModePreference={darkModePreference}
            effectiveDark={effectiveDark}
            onChangeDarkModePreference={handleChangeDarkModePreference}
          />
          <PWAInstallButton />
        </div>
        <div className="w-full max-w-md mx-auto flex flex-col items-center">
          <Login
            usuarios={state.usuarios}
            onLogin={handleLoginSuccess}
            onCreateAdmin={handleCreateAdmin}
            onRequestPinResetNotification={handleRequestPinResetNotification}
            onUpdateUserPin={handleUpdateUserPin}
          />
        </div>
        <PoweredByBadge />
      </div>
    );
  }

   // Obtener usuario activo actual (resuelto síncronamente sin parpadeo al perfil de trabajador)
  const storedSession = activeSession || readStoredSession();
  const isKnownAdmin =
    activeUserRole === 'usr-admin' ||
    activeUserRole.startsWith('usr-admin-') ||
    isAdminRole(storedSession?.rol) ||
    isAdminRole((window as any).sesionActual?.rol);
  const defaultAdminUser: Usuario = {
    id: activeUserRole || 'usr-admin',
    nombre: storedSession?.nombre || (window as any).sesionActual?.nombre || 'Administrador',
    email: 'admin@coccolefit.com',
    rol: 'admin',
    pin: ''
  };
  const defaultEmployeeUser: Usuario = {
    id: activeUserRole || 'usr-staff',
    nombre: storedSession?.nombre || (window as any).sesionActual?.nombre || 'Colaborador',
    rol: 'empleado',
    pin: ''
  };
  const currentUser = state.usuarios.find(u => 
    u.id === activeUserRole ||
    (Boolean(activeUserRole) && u.nombre?.toLowerCase() === activeUserRole.toLowerCase())
  ) || (isKnownAdmin ? defaultAdminUser : defaultEmployeeUser);

   // Obtener métricas globales del negocio
  const metrics = getGlobalMetrics(state.tareas, state.ventas, state.productos, filtroGeneral);

   // --- ACTIONS: GESTOR DE TAREAS ---
  
  const handleAddTarea = async (newTarea: Omit<Tarea, 'id'>) => {
    const assignedUser = state.usuarios.find(u => u.id === newTarea.asignado_a);
    const assignedName = assignedUser?.nombre || 'empleado';
    const TareaId = `tsk-${Date.now()}`;
    const tarea: Tarea = {
      ...newTarea,
      id: TareaId,
      fecha: newTarea.fecha || getLocalDateString()
    };

    if (!isSupabaseConfigured()) {
      setState(prev => ({
        ...prev,
          tareas: [tarea, ...prev.tareas]
      }));
      pushNotification(`Nueva tarea asignada a ${assignedName} (Local).`, 'info');
      return;
    }

    try {
       // 1. Guardar en la nube (Supabase-First)
      const ok = await insertDailyTaskInSupabase(tarea, assignedName);
      if (!ok) {
        console.error('Error Supabase INSERT: returned false');
        showErrorToast('Error al crear tarea en la nube: No se pudo guardar el registro.');
        
        pushNotification('Fallo al guardar la tarea en la nube.', 'alert');
        return;
      }

       // 2. Solo si fue exitoso en Supabase, refrescar silenciosamente
      await cargarDatosSilencioso();
      pushNotification(`Nueva tarea asignada a ${assignedName}.`, 'info');
    } catch (err: any) {
      console.error('Error in handleAddTarea:', err);
      showErrorToast('Error al crear la tarea en la nube: ' + (err?.message || err));
    }
  };

  const handleAddTareasBulk = async (newTareas: Omit<Tarea, 'id'>[]): Promise<boolean> => {
    if (newTareas.length === 0) return true;

     // Generar tareas con IDs completamente únicos usando timestamp, índice y sufijo aleatorio para evitar colisiones
    const processedTareas: Tarea[] = newTareas.map((t, idx) => {
      const uniqueSuffix = Math.random().toString(36).substring(2, 6);
      const TareaId = `tsk-${Date.now()}-${idx}-${uniqueSuffix}`;
      return {
        ...t,
        id: TareaId,
        fecha: t.fecha || getLocalDateString()
      };
    });

    if (!isSupabaseConfigured()) {
      setState(prev => ({
        ...prev,
          tareas: [...processedTareas, ...prev.tareas]
      }));
      pushNotification(`${processedTareas.length} tareas oficiales generadas correctamente (Local).`, 'info');
      return true;
    }

    try {
       // Registrar tareas una por una de forma simultánea en Supabase para evitar roundtrips secuenciales de recarga
      const promises = processedTareas.map(async (t) => {
        const assignedUser = state.usuarios.find(u => u.id === t.asignado_a);
        const assignedName = assignedUser?.nombre || 'empleado';
        return insertDailyTaskInSupabase(t, assignedName);
      });

      const results = await Promise.all(promises);
      const allOk = results.every(res => res === true);

      if (!allOk) {
        console.error('Error al insertar algunas tareas en Supabase');
        showWarningToast('Algunas tareas no se pudieron guardar en la nube. Verifique la conexión.');
      }

       // Sincronizar en memoria una sola vez al terminar todo el lote
      await cargarDatosSilencioso();
      pushNotification(`${processedTareas.length} tareas oficiales guardadas en lote correctamente.`, 'info');
      return allOk;
    } catch (err: any) {
      console.error('Error in handleAddTareasBulk:', err);
      showErrorToast('Error al registrar tareas en lote en la nube: ' + (err?.message || err));
      return false;
    }
  };

  const handleEditTarea = async (updatedTarea: Tarea) => {
    const originalTarea = state.tareas.find(t => t.id === updatedTarea.id);
    if (!originalTarea) return;

    if (!isSupabaseConfigured()) {
      setState(prev => ({
        ...prev,
          tareas: prev.tareas.map(t => t.id === updatedTarea.id ? updatedTarea : t)
      }));
      pushNotification(`Tarea "${updatedTarea.titulo}" actualizada correctamente (Local).`, 'info');
      return;
    }

    try {
       // 1. Guardar en la nube (Supabase-First)
      const assignedUser = state.usuarios.find(u => u.id === updatedTarea.asignado_a);
      const ok = await insertDailyTaskInSupabase(updatedTarea, assignedUser?.nombre);
      if (!ok) {
        console.error('Error Supabase UPDATE: returned false');
        showErrorToast('Error al actualizar la tarea en la nube: No se pudo guardar el registro.');
        
        pushNotification('Fallo al actualizar la tarea en la nube.', 'alert');
        return;
      }

       // 2. Solo si fue exitoso en Supabase, refrescar silenciosamente
      await cargarDatosSilencioso();
      pushNotification(`Tarea "${updatedTarea.titulo}" actualizada correctamente.`, 'info');
    } catch (err: any) {
      console.error('Error in handleEditTarea:', err);
      showErrorToast('Error al actualizar la tarea en la nube: ' + (err?.message || err));
    }
  };

  const handleDeleteTarea = async (id: string) => {
    const deleted = state.tareas.find(t => t.id === id);
    if (!deleted) return;

    if (!isSupabaseConfigured()) {
      setState(prev => ({
        ...prev,
          tareas: prev.tareas.filter(t => t.id !== id)
      }));
      pushNotification(`Tarea eliminada: "${deleted.titulo}" (Local)`, 'alert');
      return;
    }

    try {
       // 1. Borrar en la nube (Supabase-First)
      const ok = await deleteDailyTaskFromSupabase(id);
      if (!ok) {
        console.error('Error Supabase DELETE: returned false');
        showErrorToast('Error al borrar en la nube: No se pudo eliminar el registro.');
        
        pushNotification('Fallo al eliminar la tarea de la nube.', 'alert');
        return;
      }

       // 2. Solo si fue exitoso en Supabase, refrescar silenciosamente
      await cargarDatosSilencioso();
      pushNotification(`Tarea eliminada: "${deleted.titulo}"`, 'alert');
    } catch (err: any) {
      console.error('Error in handleDeleteTarea:', err);
      showErrorToast('Error inesperado al borrar la tarea en la nube: ' + (err?.message || err));
    }
  };

  const handleDeleteAllTareas = async (fecha?: string) => {
    const targetFecha = getLocalDateString(fecha);
    if (!isSupabaseConfigured()) {
      setState(prev => ({
        ...prev,
          tareas: prev.tareas.filter(t => t.fecha && getLocalDateString(t.fecha) !== targetFecha)
      }));
      pushNotification(`Todas las tareas de la fecha ${targetFecha} han sido eliminadas (Local)`, 'alert');
      return;
    }

    try {
      const ok = await deleteAllDailyTasksFromSupabase(targetFecha);
      if (ok) {
        setState(prev => ({
          ...prev,
          tareas: prev.tareas.filter(t => t.fecha && getLocalDateString(t.fecha) !== targetFecha)
        }));
        pushNotification(`Todas las tareas del ${targetFecha} fueron eliminadas en Supabase.`, 'alert');
      } else {
        throw new Error('No se pudo completar el borrado en Supabase.');
      }
    } catch (err: any) {
      console.error('Error in handleDeleteAllTareas:', err);
      throw err;
    }
  };

  const handleUpdateTaskOrders = async (orders: {id: string, orden: number}[]) => {
    setState(prev => ({
      ...prev,
          tareas: prev.tareas.map(t => {
        const orderMatch = orders.find(o => o.id === t.id);
        if (orderMatch) {
          return { ...t, orden: orderMatch.orden };
        }
        return t;
      })
    }));
    await updateTaskOrdersInSupabase(orders);
    await cargarDatosSilencioso();
  };

  const handleUpdateTareaEstado = async (
    id: string,
    estado: 'Pendiente' | 'En proceso' | 'Completada',
    foto_url?: string,
    nota_evidencia?: string
  ) => {
    const originalTask = state.tareas.find(t => t.id === id);
    if (!originalTask) return;

    const nowColIso = getColombiaIsoTimestamp();
    const timeStr = getColombiaTimeString();

     // 1. Actualización optimista INMEDIATA del estado local en React (0ms de latencia)
    setState(prev => ({
      ...prev,
          tareas: prev.tareas.map(t => {
        if (t.id === id) {
          const updated: Tarea = { ...t, estado };
          if (estado === 'En proceso') {
            updated.hora_inicio = t.hora_inicio || timeStr;
            updated.started_at = t.started_at || nowColIso;
          } else if (estado === 'Completada') {
            updated.hora_fin = t.hora_fin || timeStr;
            updated.completed_at = t.completed_at || nowColIso;
            if (foto_url) updated.foto_url = foto_url;
            if (nota_evidencia) updated.nota_evidencia = nota_evidencia;
          } else {
            updated.hora_inicio = undefined;
            updated.hora_fin = undefined;
            updated.started_at = undefined;
            updated.completed_at = undefined;
          }
          return updated;
        }
        return t;
      })
    }));

    const label = estado === 'Completada' ? 'completó' : estado === 'En proceso' ? 'inició' : 'marcó como pendiente';
    pushNotification(`${currentUser.nombre} ${label} la tarea: "${originalTask.titulo}"`, estado === 'Completada' ? 'success' : 'info');

    if (!isSupabaseConfigured()) return;

    try {
       // 2. Guardar en Supabase en segundo plano sin congelar la UI
      const isCompleted = estado === 'Completada';
      const success = await updateDailyTaskStatusInSupabase(
        id,
        estado,
        isCompleted,
        foto_url,
        nota_evidencia,
        estado === 'En proceso' ? (originalTask.hora_inicio || timeStr) : undefined,
        estado === 'Completada' ? (originalTask.hora_fin || timeStr) : undefined
      );

      if (success) {
        const assignedUser = state.usuarios.find(u => u.id === originalTask.asignado_a);
        const empName = assignedUser?.nombre || currentUser.nombre;
        if (empName) {
          const hoyStr = getLocalDateString();
          const userTasksRaw = state.tareas.filter(t => 
            (t.asignado_a === (assignedUser?.id || currentUser.id) || t.asignado_a === empName || !t.asignado_a) &&
            (!t.fecha || getLocalDateString(t.fecha) === hoyStr)
          );
          const deduplicatedMap = new Map<string, Tarea>();
            userTasksRaw.forEach(t => {
            const key = (t.titulo || '').trim().toLowerCase();
            const isComp = t.id === id ? estado === 'Completada' : t.estado === 'Completada';
            if (!deduplicatedMap.has(key)) {
            deduplicatedMap.set(key, { ...t, estado: isComp ? 'Completada' : t.estado });
            } else if (isComp) {
            deduplicatedMap.set(key, { ...t, estado: 'Completada' });
            }
          });
          const userTasks = Array.from(deduplicatedMap.values());
          const totalCount = userTasks.length > 24 && userTasks.length % 24 === 0 ? 24 : (userTasks.length > 0 ? Math.min(userTasks.length, 24) : 24);
          const completedCount = userTasks.filter(t => t.estado === 'Completada').length;
          guardarProgresoEnSupabase(empName, completedCount, totalCount, hoyStr);
        }
      }
    } catch (err: any) {
      console.error('Error al actualizar estado de la tarea en Supabase:', err);
    }
  };

   // --- ACTIONS: PRODUCTOS A PROMOCIONAR ---

  const handleAddProducto = async (newProd: Omit<ProductoPromocion, 'id'>) => {
    const fechaHoy = newProd.fecha || getLocalDateString();
    const mainProd: ProductoPromocion = {
      ...newProd,
      id: `prod-${Date.now()}`,
      fecha: fechaHoy
    };

     // Actualización local limpia sin duplicados por empleado
    setState(prev => {
      const existingFiltered = (prev.productos || []).filter(
          // p => p.nombre_producto.trim().toLowerCase() !== mainProd.nombre_producto.trim().toLowerCase()
      );
      return {
        ...prev,
          productos: [mainProd, ...existingFiltered]
      };
    });

    try {
      const ok = await insertCampaignProductInSupabase(mainProd);
      if (ok) {
        pushNotification(`¡Campaña de ventas "${newProd.nombre_producto}" guardada exitosamente en Supabase!`, 'success');
      } else {
        pushNotification(`Atención: Supabase no permitió guardar. Ejecuta 'ALTER TABLE public.campaign_products DISABLE ROW LEVEL SECURITY;' en tu SQL Editor de Supabase.`, 'alert');
      }
      await cargarDatosSilencioso();
    } catch (err) {
      console.error('Error insertando producto de campaña:', err);
    }
  };

  const handleEditProducto = async (updatedProd: ProductoPromocion) => {
     // Actualización local para velocidad inmediata de interfaz
    setState(prev => ({
      ...prev,
          productos: prev.productos.map(p => p.id === updatedProd.id ? updatedProd : p)
    }));

    if (!isSupabaseConfigured()) {
      pushNotification(`Se actualizó "${updatedProd.nombre_producto}" en la campaña diaria.`, 'success');
      return;
    }

    try {
      const ok = await updateCampaignProductInSupabase(updatedProd);
      if (ok) {
        pushNotification(`¡Sincronizado! Se actualizó "${updatedProd.nombre_producto}" en la nube.`, 'success');
      } else {
        pushNotification(`Se actualizó "${updatedProd.nombre_producto}" localmente (Error al sincronizar)`, 'info');
      }
      await cargarDatosSilencioso();
    } catch (err) {
      console.error('Error actualizando producto de campaña en Supabase:', err);
    }
  };

  const handleDeleteProducto = async (id: string) => {
    const prodToDelete = state.productos.find(p => p.id === id);
    if (!prodToDelete) return;

     // Actualización local para velocidad inmediata de interfaz
    setState(prev => ({
      ...prev,
          productos: prev.productos.filter(p => p.id !== id)
    }));

    if (!isSupabaseConfigured()) {
      pushNotification(`Se eliminó "${prodToDelete.nombre_producto}" de la campaña diaria.`, 'info');
      return;
    }

    try {
      const ok = await deleteCampaignProductFromSupabase(id);
      if (ok) {
        pushNotification(`¡Sincronizado! Se eliminó "${prodToDelete.nombre_producto}" de la nube.`, 'info');
      } else {
        pushNotification(`Se eliminó "${prodToDelete.nombre_producto}" localmente (Error al borrar de Supabase)`, 'info');
      }
      await cargarDatosSilencioso();
    } catch (err) {
      console.error('Error eliminando producto de campaña de Supabase:', err);
    }
  };

   // --- ACTIONS: VENTAS SUGERIDAS (+1 CONTADOR EXPRESS) ---

  const handleAddVentaSugerida = (producto_id: string, usuario_id: string, metodo_pago: string) => {
    const todayStr = getLocalDateString();
    
    setState(prev => {
       // Buscar si ya hay un registro de este producto y usuario hoy para acumularlo, o crear uno nuevo
      const existingIdx = prev.ventas.findIndex(v => v.producto_id === producto_id && v.usuario_id === usuario_id && v.fecha === todayStr);
      
      let updatedVentas = [...prev.ventas];
      if (existingIdx !== -1) {
          updatedVentas[existingIdx] = {
          ...updatedVentas[existingIdx],
          unidades_contadas: updatedVentas[existingIdx].unidades_contadas + 1,
          metodo_pago
        };
      } else {
        const newVenta: RegistroVenta = {
          id: `v-${Date.now()}`,
          producto_id,
          usuario_id,
          fecha: todayStr,
          unidades_contadas: 1,
          metodo_pago
        };
        updatedVentas.push(newVenta);
      }
      
      return {
        ...prev,
          ventas: updatedVentas
      };
    });

    const prod = state.productos.find(p => p.id === producto_id);
    const prodCat = state.productosCatalogo?.find(pc => pc.nombre.toLowerCase().includes(prod?.nombre_producto.toLowerCase() || '') || pc.id === producto_id);
    const emp = state.usuarios.find(u => u.id === usuario_id);

    const nombreProd = prod?.nombre_producto || 'Venta Sugerida';
    const precioProd = prodCat?.precio || 45.00;

    pushNotification(`¡${emp?.nombre} vendió 1 adición de ${nombreProd}! (+${prod?.puntos_por_unidad || 5} pts)`, 'success');
  };

   // --- ACTIONS: FICHAJE / ASISTENCIA ---

  const handleRegistrarFichaje = async (usuario_id: string, tipo: 'entrada' | 'salida', horaPersonalizada?: string) => {
    const todayStr = getLocalDateString();
    const now = new Date();
    const timeStr = horaPersonalizada || `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const empObj = state.usuarios.find(u => u.id === usuario_id);
    const empNombre = empObj?.nombre || 'Empleado';

     // Evaluar puntualidad de manera inteligente basada en el horario asignado al trabajador para el día de hoy
    const evaluacionPuntualidad = evaluarPuntualidadFichaje(
      timeStr,
      usuario_id,
      state.horarios || [],
      todayStr,
      10
    );
    const punctual = evaluacionPuntualidad.puntual;

    let updatedFichajes = [...state.fichajes];
    let fichajeToSave: Fichaje | null = null;

    if (tipo === 'entrada') {
      const existingIdx = updatedFichajes.findIndex(f => (f.usuario_id === usuario_id || (f as any).empleado_id === usuario_id) && f.fecha === todayStr);
      if (existingIdx !== -1) {
        const updated = {
          ...updatedFichajes[existingIdx],
          hora_entrada: timeStr,
          puntual: punctual,
          activo: true
        };
          updatedFichajes[existingIdx] = updated;
          // fichajeToSave = updated;
      } else {
        const newFichaje: Fichaje = {
          id: `f-${Date.now()}`,
          usuario_id,
          fecha: todayStr,
          hora_entrada: timeStr,
          puntual: punctual,
          activo: true
        };
            updatedFichajes.push(newFichaje);
          // fichajeToSave = newFichaje;
      }
      pushNotification(`${empNombre} registró ENTRADA a las ${timeStr} — ${evaluacionPuntualidad.mensaje}`, punctual ? 'success' : 'info');
    } else {
          // Salida: actualizar registro activo de hoy
      let duracionTexto = '';
          updatedFichajes = updatedFichajes.map(f => {
        if ((f.usuario_id === usuario_id || (f as any).empleado_id === usuario_id) && (f.activo || !f.hora_salida)) {
          const dur = calcularHorasTurno(f.hora_entrada, timeStr);
          // duracionTexto = dur.texto;
          const updated = {
            ...f,
          // hora_salida: timeStr,
          // activo: false
          };
          // fichajeToSave = updated;
          return updated;
        }
        return f;
      });
      if (duracionTexto) {
        pushNotification(`¡${empNombre} registró SALIDA a las ${timeStr}! Total trabajado: ${duracionTexto}.`, 'success');
      } else {
        pushNotification(`${empNombre} registró SALIDA a las ${timeStr}. Turno finalizado.`, 'info');
      }
    }

     // Actualizar estado local inmediatamente
    setState(prev => ({
      ...prev,
          fichajes: updatedFichajes
    }));

    try {
      localStorage.setItem('coccole_fichajes', JSON.stringify(updatedFichajes));
    } catch (e) {}

     // Guardar en Supabase en la nube
    if (fichajeToSave) {
      try {
        const ok = await saveFichajeToSupabase(fichajeToSave, empNombre);
        if (ok) {
          console.log('✅ Fichaje sincronizado en Supabase con éxito');
        } else {
          console.warn('⚠️ No se pudo guardar fichaje en Supabase, conservado localmente');
        }
      } catch (err) {
        console.error('Error guardando fichaje en Supabase:', err);
      }
    }
  };

  const handleDeleteFichaje = async (id: string) => {
    setState(prev => {
      const updated = prev.fichajes.filter(f => f.id !== id);
      try {
        localStorage.setItem('coccole_fichajes', JSON.stringify(updated));
      } catch (e) {}
      return {
        ...prev,
          fichajes: updated
      };
    });

    try {
      await deleteTimeEntryFromSupabase(id);
    } catch (e) {
      console.error('Error eliminando fichaje en Supabase:', e);
    }

    pushNotification('Registro de asistencia eliminado de la bitácora.', 'info');
  };

   // --- ACTIONS: GESTION DE TRABAJADORES (EDITAR, ELIMINAR, CREAR) ---

  const handleCreateUsuario = async (newUsr: Omit<Usuario, 'id'>, adminPin?: string): Promise<boolean> => {
    try {
      const userId = typeof crypto !== 'undefined' && crypto.randomUUID ? `usr-${crypto.randomUUID()}` : `usr-${Date.now()}`;
      const emailVal = newUsr.email && newUsr.email.trim() ? newUsr.email.trim() : `${userId}@coccolefit.local`;
      const pinToAssign = String(newUsr.pin || '').trim();
      const newUser: Usuario = {
        ...newUsr,
        id: userId,
        email: emailVal,
        pin: isSupabaseConfigured() ? '' : pinToAssign
      };

      const result = await upsertProfileInSupabase(newUser);
      if (!result.success) {
        console.error('Error al guardar perfil:', result.error);
        pushNotification(`Error al guardar perfil: ${result.error}`, 'alert');
        return false;
      }

      const savedId = result.id || userId;
      const savedUser: Usuario = { ...newUser, id: savedId };

      if (isSupabaseConfigured() && pinToAssign) {
        const pinOk = await actualizarPinEnSupabase(savedId, pinToAssign, adminPin);
        setState(prev => ({
          ...prev,
          usuarios: prev.usuarios.some(u => u.id === savedId)
            ? prev.usuarios.map(u => (u.id === savedId ? savedUser : u))
            : [...prev.usuarios, savedUser]
        }));
        if (!pinOk) {
          pushNotification('Perfil creado, pero no se pudo asignar el PIN. Verifica tu PIN de administrador.', 'alert');
          return false;
        }
      } else {
        setState(prev => ({
          ...prev,
          usuarios: prev.usuarios.some(u => u.id === savedId)
            ? prev.usuarios.map(u => (u.id === savedId ? savedUser : u))
            : [...prev.usuarios, savedUser]
        }));
      }

      pushNotification('Colaborador registrado correctamente', 'success');
      return true;
    } catch (error) {
      console.error('Error al guardar perfil:', error);
      pushNotification(`Error al guardar perfil: ${error}`, 'alert');
      return false;
    }
  };

  const handleEditUsuario = async (updatedUsr: Usuario): Promise<boolean> => {
    try {
      const result = await upsertProfileInSupabase(updatedUsr);
      if (result.success) {
        setState(prev => ({
          ...prev,
          usuarios: prev.usuarios.map(u => u.id === updatedUsr.id ? updatedUsr : u)
        }));
        pushNotification(`Perfil de ${updatedUsr.nombre} actualizado correctamente.`, 'success');
        return true;
      } else {
        console.error('Error al guardar perfil:', result.error);
        pushNotification(`Error al guardar perfil: ${result.error}`, 'alert');
        return false;
      }
    } catch (error) {
      console.error('Error al guardar perfil:', error);
      pushNotification(`Error al guardar perfil: ${error}`, 'alert');
      return false;
    }
  };

  const handleDeleteUsuario = (id: string) => {
    if (id === 'usr-admin') {
      showWarningToast('No se puede eliminar al usuario administrador.');
      return;
    }
    setState(prev => {
      const emp = prev.usuarios.find(u => u.id === id);
      return {
        ...prev,
          usuarios: prev.usuarios.filter(u => u.id !== id),
          tareas: prev.tareas.filter(t => t.asignado_a !== id),
          fichajes: prev.fichajes.filter(f => f.usuario_id !== id)
      };
    });
    pushNotification('Trabajador eliminado del sistema de Coccole Fit.', 'alert');
  };

   // --- ACTIONS: REGISTRO DE FEEDBACK / CONVERSACIONES ---

  const handleAddFeedback = (newFb: Omit<Feedback, 'id' | 'fecha'>) => {
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    const fb: Feedback = {
      ...newFb,
      id: `fb-${Date.now()}`,
      fecha: dateStr
    };

    setState(prev => ({
      ...prev,
          feedbacks: [fb, ...(prev.feedbacks || [])]
    }));

    const empName = state.usuarios.find(u => u.id === newFb.usuario_id)?.nombre || 'Trabajador';
    pushNotification(`Conversación registrada para ${empName}: "${newFb.titulo}"`, 'success');
  };

   // --- ACTIONS: INCIDENCIAS ---

  const handleAddIncidencia = (newInc: Omit<Incidencia, 'id'>) => {
    const inc: Incidencia = {
      ...newInc,
      id: `inc-${Date.now()}`
    };
    setState(prev => ({
      ...prev,
          incidencias: [inc, ...prev.incidencias]
    }));
    pushNotification(`ALERTA: Reporte de ${newInc.tipo} enviado por ${currentUser.nombre}.`, 'alert');
  };

  const handleResolveIncidencia = (id: string) => {
    setState(prev => ({
      ...prev,
          incidencias: prev.incidencias.map(i => i.id === id ? { ...i, estado: 'Resuelta' } : i)
    }));
    pushNotification('Incidencia resuelta por el administrador.', 'success');
  };

   // --- ACTIONS: INVENTARIO INTEGRADO ---

  const handleUpdateStock = async (itemId: string, newStock: number, nombreUsuario: string) => {
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    let targetItemToPersist: InventarioItem | null = null;

    setState(prev => {
      let extraIncidencia: Incidencia | null = null;
      let extraAlertaPanico: AlertaPanico | null = null;

      const updatedInventario = (prev.inventario || []).map(item => {
        if (item.id === itemId) {
          const updated = {
            ...item
          };
          
          if (updated.stock_actual <= updated.stock_minimo_alerta) {
            const hasIncidencia = prev.incidencias.some(i => i.titulo.includes(item.nombre) && i.estado === 'Pendiente');
            if (!hasIncidencia) {
              // Alerta de stock bajo
            }
          }

          if (updated.stock_actual === 0) {
            // Stock agotado
          }

          return updated;
        }
        return item;
      });
      return {
        ...prev,
          inventario: updatedInventario,
          // incidencias: extraIncidencia ? [extraIncidencia, ...prev.incidencias] : prev.incidencias,
          alertasPanico: extraAlertaPanico ? [extraAlertaPanico, ...(prev.alertasPanico || [])] : (prev.alertasPanico || [])
      };
    });

    if (targetItemToPersist) {
      await upsertInventoryInSupabase(targetItemToPersist);
    }

    const item = (state.inventario || []).find(i => i.id === itemId);
    if (item) {
      if (Number(newStock) === 0) {
        pushNotification(`ALERTA DE PÁNICO: Se reportó STOCK CERO en "${item.nombre}" por ${currentUser.nombre}!`, 'alert');
        // playPanicSound();
      } else if (Number(newStock) <= item.stock_minimo_alerta) {
        pushNotification(`Stock de "${item.nombre}" actualizado a ${newStock} ${item.unidad} (BAJO EL MÍNIMO!)`, 'alert');
      } else {
        pushNotification(`Stock de "${item.nombre}" actualizado a ${newStock} ${item.unidad}.`, 'success');
      }
    }
  };

  const handleAtenderAlertaPanico = (alertaId: string) => {
    setState(prev => ({
      ...prev,
          alertasPanico: (prev.alertasPanico || []).map(a => a.id === alertaId ? { ...a, atendida: true } : a)
    }));
    pushNotification('La alerta de pánico ha sido atendida y reabastecida.', 'success');
  };

  const handleRegistrarCuadreCaja = (cuadre: Omit<CuadreCaja, 'id'>) => {
    const nuevoCuadre: CuadreCaja = {
      ...cuadre,
      id: `cuadre-${Date.now()}`
    };
    setState(prev => ({
      ...prev,
          cuadresCaja: [nuevoCuadre, ...(prev.cuadresCaja || [])]
    }));

     // Sincronizar Cierre de Turno / Cuadre en Supabase
    insertTimeEntryInSupabase(nuevoCuadre);

    const colaborador = cuadre.empleado_nombre || cuadre.usuario_nombre || 'Colaborador';
    const ef = cuadre.efectivo_esperado || 0;
    const tar = cuadre.tarjeta_esperado || 0;
    const tr = cuadre.transferencia_esperado || 0;
    const rap = cuadre.rappi_esperado || 0;
    const reg = cuadre.tarjeta_regalo_esperado || 0;
    const totalGeneral = cuadre.total_ventas_dia || (ef + tar + tr + rap + reg);

    const dif = cuadre.diferencia_total ?? ((cuadre.efectivo_contado || 0) - ef);
    let estadoValidacion = "Efectivo Conciliado (Sin Diferencia)";
    if (Math.abs(dif) >= 0.01) {
      if (dif < 0) {
          // estadoValidacion = `Diferencia en Efectivo: -$${Math.abs(dif).toFixed(2)} (Faltante en caja)`;
      } else {
          // estadoValidacion = `Diferencia en Efectivo: +$${dif.toFixed(2)} (Sobrante en caja)`;
      }
    }

    pushNotification(`Cierre de caja de ${colaborador} enviado a revisión. Total: ${formatMoney(totalGeneral)}`, 'success');
  };

  const handleConfirmarLecturaAnuncio = (anuncioId: string, usuarioId: string) => {
    setState(prev => ({
      ...prev,
      anuncios: prev.anuncios.map(an => {
        if (an.id === anuncioId) {
          const reads = an.lecturas_confirmadas || [];
          if (!reads.includes(usuarioId)) {
            return {
              ...an,
              lecturas_confirmadas: [...reads, usuarioId]
            };
          }
        }
        return an;
      })
    }));
    pushNotification('Confirmación de lectura enviada correctamente.', 'success');
  };

  const handleDuplicarHorarios = async () => {
    const baseTurnos = state.horarios && state.horarios.length > 0 ? state.horarios : [
      { id: 'sch-1', usuario_id: 'usr-1', dia_semana: 'Lunes' as const, hora_entrada: '08:00', hora_salida: '16:00', nota: 'Apertura' },
      { id: 'sch-2', usuario_id: 'usr-1', dia_semana: 'Martes' as const, hora_entrada: '08:00', hora_salida: '16:00', nota: 'Apertura' },
      { id: 'sch-3', usuario_id: 'usr-1', dia_semana: 'Miércoles' as const, hora_entrada: '08:00', hora_salida: '16:00', nota: 'Apertura' },
      { id: 'sch-4', usuario_id: 'usr-2', dia_semana: 'Jueves' as const, hora_entrada: '12:00', hora_salida: '20:00', nota: 'Tarde' },
      { id: 'sch-5', usuario_id: 'usr-2', dia_semana: 'Viernes' as const, hora_entrada: '12:00', hora_salida: '20:00', nota: 'Tarde' },
      { id: 'sch-6', usuario_id: 'usr-3', dia_semana: 'Sábado' as const, hora_entrada: '09:00', hora_salida: '17:00', nota: 'Finde' },
    ];
    
    const duplicated = baseTurnos.map(t => ({
      ...t,
          // id: `shift_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`
    }));
    
    setState(prev => ({
      ...prev,
          horarios: duplicated
    }));

    try {
      localStorage.setItem('coccole_horarios', JSON.stringify(duplicated));
      await saveSchedulesBulkToSupabase(duplicated);
    } catch (e) {}

    pushNotification('Se duplicaron con éxito todos los horarios de la semana anterior para la semana activa actual.', 'success');
  };

  const handleSaveInventarioItem = async (item: Omit<InventarioItem, 'id'> & { id?: string }) => {
    let savedItem: InventarioItem;
    const nowStr = getLocalDateString();
    if (item.id) {
      const items = state.inventario || [];
      const existing = items.find(i => i.id === item.id);
      savedItem = {
        ...existing,
        ...item,
        ultima_actualizacion_fecha: nowStr,
        ultima_actualizacion_por: 'Administrador'
      } as InventarioItem;
      setState(prev => {
        const currentItems = prev.inventario || [];
        const updated = currentItems.map(i => i.id === item.id ? savedItem : i);
        return { ...prev, inventario: updated };
      });
      pushNotification('Item de inventario guardado exitosamente.', 'success');
    } else {
      savedItem = {
        ...item,
        id: item.id || `inv-${Date.now()}`,
        ultima_actualizacion_fecha: nowStr,
        ultima_actualizacion_por: 'Administrador'
      } as InventarioItem;
      setState(prev => {
        const currentItems = prev.inventario || [];
        return { ...prev, inventario: [...currentItems, savedItem] };
      });
      pushNotification('Item de inventario guardado exitosamente.', 'success');
    }

    try {
      await upsertInventoryInSupabase(savedItem);
      const latestInventory = await fetchInventoryFromSupabase();
      if (latestInventory !== null) {
        setState(prev => ({ ...prev, inventario: latestInventory }));
      }
    } catch (err) {
      console.error('Error guardando inventario en Supabase:', err);
    }
  };

  const handleBulkSaveInventario = async (items: InventarioItem[]) => {
    if (!items || items.length === 0) return;

    setState(prev => {
      const existing = [...(prev.inventario || [])];
      items.forEach(newItem => {
        const idx = existing.findIndex(i => i.nombre.toLowerCase().trim() === newItem.nombre.toLowerCase().trim());
        if (idx >= 0) {
          existing[idx] = { ...existing[idx], ...newItem };
        } else {
          existing.push(newItem);
        }
      });
      return { ...prev, inventario: existing };
    });
      try {
        await upsertInventoryBatchInSupabase(items);
        const latestInventory = await fetchInventoryFromSupabase();
        if (latestInventory !== null) {
          setState(prev => ({ ...prev, inventario: latestInventory }));
        }
      } catch (err) {
        console.error('Error guardando lote de inventario en Supabase:', err);
      }
  };

  const handleDeleteInventarioItem = async (id: string) => {
    const deleted = (state.inventario || []).find(i => i.id === id);
    setState(prev => {
      const filtered = (prev.inventario || []).filter(i => i.id !== id);
      return { ...prev, inventario: filtered };
    });
    if (deleted) {
      pushNotification(`Eliminado de inventario: "${deleted.nombre}"`, 'alert');
    }

    try {
      await deleteInventoryFromSupabase(id);
      const latestInventory = await fetchInventoryFromSupabase();
      if (latestInventory !== null) {
        setState(prev => ({ ...prev, inventario: latestInventory }));
      }
    } catch (err) {
      console.error('Error eliminando inventario de Supabase:', err);
    }
  };

   // --- ACTIONS: GESTIÓN DE HORARIOS Y TURNOS ---

  const handleSaveTurno = async (turno: Omit<TurnoSemanal, 'id'> & { id?: string }) => {
    const emp = state.usuarios.find(u => u.id === turno.usuario_id);
    const empNombre = emp?.nombre || turno.usuario_id;
    const shiftId = turno.id || (`shift_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);

    const turnoFinal: TurnoSemanal = {
      id: shiftId,
      usuario_id: turno.usuario_id,
      dia_semana: turno.dia_semana,
      hora_entrada: turno.hora_entrada,
      hora_salida: turno.hora_salida,
      nota: turno.nota
    };

    let updatedHorarios: TurnoSemanal[] = [];
    setState(prev => {
      const turnos = prev.horarios || [];
      if (turno.id) {
          updatedHorarios = turnos.map(t => t.id === turno.id ? turnoFinal : t);
        pushNotification(`Turno de ${empNombre} actualizado para el ${turno.dia_semana}.`, 'success');
      } else {
          updatedHorarios = [...turnos, turnoFinal];
        pushNotification(`Turno programado para ${empNombre} el ${turno.dia_semana}.`, 'success');
      }
      try {
        localStorage.setItem('coccole_horarios', JSON.stringify(updatedHorarios));
      } catch (e) {}
      return { ...prev, horarios: updatedHorarios };
    });

    try {
      await insertScheduleInSupabase({
        id: shiftId,
        usuario_id: turno.usuario_id,
        employee_name: empNombre,
        dia_semana: turno.dia_semana,
        hora_entrada: turno.hora_entrada,
        hora_salida: turno.hora_salida,
        nota: turno.nota
      });
    } catch (err) {
      console.error('Error guardando horario en Supabase:', err);
    }
  };

  const handleDeleteTurno = async (id: string, turnoObj?: TurnoSemanal) => {
    let usuarioId = turnoObj?.usuario_id;
    let diaSemana = turnoObj?.dia_semana;

    if (!usuarioId || !diaSemana) {
      const match = (state.horarios || []).find(t => t.id === id);
      if (match) {
          // usuarioId = match.usuario_id;
          // diaSemana = match.dia_semana;
      }
    }

    setState(prev => {
      const filtered = (prev.horarios || []).filter(t => {
        if (t.id === id) return false;
        if (usuarioId && diaSemana && (t.usuario_id === usuarioId || (t as any).employee_id === usuarioId) && (t.dia_semana === diaSemana || (t as any).day_of_week === diaSemana)) {
          return false;
        }
        return true;
      });
      try {
        localStorage.setItem('coccole_horarios', JSON.stringify(filtered));
      } catch (e) {}
      pushNotification('Turno removido del calendario de la semana.', 'alert');
      return { ...prev, horarios: filtered };
    });

    try {
      await deleteScheduleFromSupabase(id, usuarioId, diaSemana);
    } catch (err) {
      console.error('Error eliminando turno de Supabase:', err);
    }
  };

   // --- ACTIONS: GASTOS ---
  
  const handleAddTarjetaRegalo = async (card: TarjetaRegalo) => {
    setTarjetasRegalo(prev => [card, ...prev.filter(c => c.codigo !== card.codigo)]);
    const res = await insertGiftCardInSupabase(card);
    if (!res.success && res.error && !res.error.includes('duplicate key') && !res.error.includes('23505') && !res.error.includes('gift_cards_code_key')) {
      pushNotification(res.error || 'Error al guardar la tarjeta en Supabase.', 'alert');
      return;
    }
    const updated = await fetchGiftCardsFromSupabase();
    if (updated && updated.length > 0) {
      setTarjetasRegalo(updated);
    }
    pushNotification(`Tarjeta Regalo ${card.codigo} por $${Number(card.monto_inicial || 0).toLocaleString('es-CO')} guardada exitosamente en Supabase.`, 'info');
  };

  const handleRedeemTarjetaRegalo = async (codigo: string, monto: number): Promise<{ success: boolean; saldoRestante: number; error?: string }> => {
    const res = await redeemGiftCardInSupabase(codigo, monto);
    if (res.success) {
      const updated = await fetchGiftCardsFromSupabase();
      if (updated) {
        setTarjetasRegalo(updated);
      }
    }
    return res;
  };

  const handleDeleteTarjetaRegalo = async (id: string) => {
    await deleteGiftCardFromSupabase(id);
    const updated = await fetchGiftCardsFromSupabase();
    if (updated) {
      setTarjetasRegalo(updated);
    }
    pushNotification('Tarjeta regalo eliminada correctamente de Supabase.', 'info');
  };

  const handleSaveGasto = async (gastoData: Omit<Gasto, 'id'> & { id?: string }) => {
    const id = gastoData.id || `gasto-${Date.now()}`;
    const nuevoGasto: Gasto = {
      id,
      fecha: gastoData.fecha || getLocalDateString(),
      descripcion: gastoData.descripcion,
      categoria: gastoData.categoria,
      monto: Number(gastoData.monto) || 0,
      metodo_pago: gastoData.metodo_pago || 'Efectivo',
      registrado_por: gastoData.registrado_por || 'Colaborador',
      usuario_id: gastoData.usuario_id
    };

    setState(prev => {
      const existingIdx = (prev.gastos || []).findIndex(g => g.id === id);
      let updated: Gasto[];
      if (existingIdx !== -1) {
          updated = (prev.gastos || []).map(g => g.id === id ? nuevoGasto : g);
      } else {
          updated = [nuevoGasto, ...(prev.gastos || [])];
      }
      try {
        localStorage.setItem('coccole_gastos', JSON.stringify(updated));
      } catch (e) {}
      return { ...prev, gastos: updated };
    });

    pushNotification(`Gasto registrado: ${nuevoGasto.descripcion} ($${nuevoGasto.monto})`, 'success');
    await insertGastoInSupabase(nuevoGasto);
  };

  const handleDeleteGasto = async (id: string) => {
    setState(prev => {
      const filtered = (prev.gastos || []).filter(g => g.id !== id);
      try {
        localStorage.setItem('coccole_gastos', JSON.stringify(filtered));
      } catch (e) {}
      return { ...prev, gastos: filtered };
    });
    pushNotification('Gasto eliminado exitosamente.', 'info');
    await deleteGastoFromSupabase(id);
  };

   // --- ACTIONS: ANUNCIOS ---

  const handleAddAnuncio = async (newAn: Anuncio | Omit<Anuncio, 'id'>) => {
    const hasPreassignedId = Boolean((newAn as any).id);
    const anId = (newAn as any).id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `an-${Date.now()}`);
    const an: Anuncio = {
      ...newAn,
      id: anId,
      activo: newAn.activo !== undefined ? newAn.activo : true,
      fecha_creacion: newAn.fecha_creacion || getColombiaIsoTimestamp()
    };

    setState(prev => ({
      ...prev,
          anuncios: [an, ...prev.anuncios.filter(a => a.id !== anId)]
    }));
    pushNotification('Nuevo comunicado publicado en el tablero.', 'success');

     // Si no fue guardado previamente con ID asignado, guardar en Supabase
    if (!hasPreassignedId && isSupabaseConfigured()) {
      try {
        await insertAnnouncementInSupabase({
          titulo: an.titulo,
          contenido: an.contenido,
          activo: an.activo !== false,
          prioridad: 'normal',
          fecha_creacion: an.fecha_creacion
        });
      } catch (err) {
        console.error('Error al insertar comunicado en Supabase:', err);
      }
    }
  };

  const handleDeleteAnuncio = async (id: string) => {
    setState(prev => ({
      ...prev,
          anuncios: prev.anuncios.filter(an => an.id !== id)
    }));
    pushNotification('Comunicado eliminado del sistema.', 'alert');

    if (isSupabaseConfigured()) {
      try {
        await deleteAnnouncementFromSupabase(id);
      } catch (err) {
        console.error('Error al eliminar comunicado en Supabase:', err);
      }
    }
  };

  const handleToggleAnuncioActivo = async (id: string, activo: boolean) => {
    setState(prev => ({
      ...prev,
          anuncios: prev.anuncios.map(an => an.id === id ? { ...an, activo } : an)
    }));
    pushNotification(activo ? 'Comunicado activado.' : 'Comunicado desactivado.', 'info');

    if (isSupabaseConfigured()) {
      try {
        await updateAnnouncementInSupabase(id, { activo });
      } catch (err) {
        console.error('Error al actualizar estado del comunicado en Supabase:', err);
      }
    }
  };

   // --- ACTIONS: CATÁLOGO DE PRODUCTOS (CÓDIGOS Y PRECIOS) ---

  const handleSaveProductoCatalogo = async (prod: Omit<Producto, 'id'> & { id?: string }) => {
    const finalId = prod.id || `cat-${Date.now()}`;
    const cleanCodigo = (prod.codigo || '').toUpperCase().trim();
    const cleanNombre = (prod.nombre || '').trim();
    const vb = Number(prod.valor_bruto != null ? prod.valor_bruto : prod.precio) || 0;
    const desc = Number(prod.descuento || 0);
    const subt = Number(prod.subtotal != null ? prod.subtotal : Math.max(0, vb - desc));
    const imp = Number(prod.impuesto_cargo || 0);
    const tot = Number(prod.total != null ? prod.total : prod.precio) || (subt + imp);
    const costo = Number(prod.precio_costo || 0);
    const ganancia = Number(prod.margen_ganancia != null ? prod.margen_ganancia : (tot - costo));

    const productToSave: Producto = {
      ...prod,
      id: finalId,
      codigo: cleanCodigo,
      nombre: cleanNombre,
      categoria: prod.categoria || 'General',
      valor_bruto: vb,
      descuento: desc,
      subtotal: subt,
      impuesto_cargo: imp,
      total: tot,
      precio: tot,
      precio_costo: costo,
      margen_ganancia: ganancia
    };

    setState(prev => {
      const catalog = prev.productosCatalogo || [];
      const isExisting = catalog.some(p => p.id === productToSave.id || p.codigo === productToSave.codigo);
      let updatedCatalog: Producto[];
      if (isExisting) {
          updatedCatalog = catalog.map(p => (p.id === productToSave.id || p.codigo === productToSave.codigo) ? productToSave : p);
        pushNotification(`Producto "${productToSave.nombre}" actualizado en catálogo.`, 'success');
      } else {
          updatedCatalog = [...catalog, productToSave];
        pushNotification(`Producto "${productToSave.nombre}" registrado con código ${productToSave.codigo}.`, 'success');
      }
      try {
        localStorage.setItem('coccole_productos_catalogo', JSON.stringify(updatedCatalog));
      } catch (e) {
        console.error('Error saving coccole_productos_catalogo to localStorage:', e);
      }
      return { ...prev, productosCatalogo: updatedCatalog };
    });

    if (isSupabaseConfigured()) {
      try {
        await upsertCatalogProductInSupabase(productToSave);
      } catch (e) {
        console.error('Error al guardar en Supabase:', e);
      }
    }
  };

  const handleBulkImportCatalog = async (processedProducts: Producto[]) => {
    setState(prev => {
      const catalog = prev.productosCatalogo || [];
      const updatedCatalog = [...catalog];
      processedProducts.forEach(newP => {
        const existingIdx = updatedCatalog.findIndex(cp => cp.codigo === newP.codigo);
        if (existingIdx >= 0) {
          updatedCatalog[existingIdx] = { ...updatedCatalog[existingIdx], ...newP };
        } else {
          updatedCatalog.push(newP);
        }
      });

      try {
        localStorage.setItem('coccole_productos_catalogo', JSON.stringify(updatedCatalog));
      } catch (e) {
        console.error('Error saving coccole_productos_catalogo to localStorage:', e);
      }

      pushNotification(`Carga masiva completada: ${processedProducts.length} productos procesados.`, 'success');
      return { ...prev, productosCatalogo: updatedCatalog };
    });

    if (isSupabaseConfigured()) {
      try {
        await upsertCatalogProductsBatchInSupabase(processedProducts);
      } catch (err) {
        console.error('Error batch saving catalog:', err);
      }
    }
  };

  const handleDeleteProductoCatalogo = async (id: string) => {
    setState(prev => ({
      ...prev,
      productosCatalogo: (prev.productosCatalogo || []).filter(p => p.id !== id)
    }));

    if (isSupabaseConfigured()) {
      try {
        await deleteCatalogProductFromSupabase(id);
      } catch (err) {
        console.error('Error al eliminar producto del catálogo en Supabase:', err);
      }
    }
  };
   // --- ACTIONS: REGISTRO DE VENTAS DEL DÍA (EMPLEADOS) ---

  const handleRegistrarVenta = (nuevaVenta: Omit<Venta, 'id' | 'vendedor_nombre'>) => {
    const seller = state.usuarios.find(u => u.id === nuevaVenta.usuario_id || u.id === (nuevaVenta as any).cajero_id);
    const vendedorNombre = seller?.nombre || (nuevaVenta as any).cajero_nombre || 'Empleado';
    const venta: Venta = {
      ...nuevaVenta,
      id: `vreg-${Date.now()}`,
      vendedor_nombre: vendedorNombre
    };

    let updatedClientes = [...(state.clientes || [])];
    const saleTotal = Number(nuevaVenta.total || 0);
    const qualifiesForSticker = saleTotal >= MIN_PURCHASE_FOR_STICKER;
    let finalStickersAfterSale = qualifiesForSticker ? 2 : 1;
    let rewardWasRedeemedNow = qualifiesForSticker && Boolean(nuevaVenta.cliente_reward_redeemed_now);

    if (nuevaVenta.cliente_telefono) {
      const cleanPhone = nuevaVenta.cliente_telefono.trim();
      const existingIdx = updatedClientes.findIndex(
        c => c.telefono.replace(/\D/g, '') === cleanPhone.replace(/\D/g, '') || c.telefono === cleanPhone
      );
      const today = getLocalDateString();

      if (existingIdx >= 0) {
        const existing = updatedClientes[existingIdx];
        const prevStickers =
          existing.stickers_count !== undefined && existing.stickers_count !== null && Number(existing.stickers_count) > 0
            ? Number(existing.stickers_count)
            : Math.max(
                Number(existing.visitas_acumuladas ?? 0),
                Number(existing.total_compras_count ?? 0),
                1
              );

        const prevRewards = Number(existing.rewards_redeemed ?? 0);
        const loyaltyCalc = calculateLoyaltyAfterSale(prevStickers, prevRewards, saleTotal);

        const nextStickers = loyaltyCalc.qualifiesForSticker
          ? (loyaltyCalc.rewardRedeemedNow
              ? 1
              : Number(nuevaVenta.cliente_stickers_count) || loyaltyCalc.nextStickers)
          : prevStickers;

        const nextRewards = loyaltyCalc.qualifiesForSticker && loyaltyCalc.rewardRedeemedNow
          ? Math.max(Number(nuevaVenta.cliente_rewards_redeemed || 0), loyaltyCalc.nextRewards)
          : prevRewards;

        rewardWasRedeemedNow = loyaltyCalc.qualifiesForSticker && loyaltyCalc.rewardRedeemedNow;
        finalStickersAfterSale = nextStickers;

        const updatedCli: Cliente = {
          ...existing,
          nombre: nuevaVenta.cliente_nombre || existing.nombre,
          total_compras_monto: Number(existing.total_compras_monto || 0) + saleTotal,
          total_compras_count: Number(existing.total_compras_count || 0) + 1,
          visitas_acumuladas: nextStickers,
          stickers_count: nextStickers,
          rewards_redeemed: nextRewards,
          ultima_fecha_compra: today
        };
        updatedClientes[existingIdx] = updatedCli;
        upsertCustomerInSupabase(updatedCli);
      } else if (nuevaVenta.cliente_nombre) {
        const nextStickers = qualifiesForSticker
          ? (Number(nuevaVenta.cliente_stickers_count) || 2)
          : 1;
        const nextRewards = Number(nuevaVenta.cliente_rewards_redeemed ?? 0);
        finalStickersAfterSale = nextStickers;

        const newCli: Cliente = {
          id: (nuevaVenta as any).cliente_id || `cli-${cleanPhone.replace(/\D/g, '') || Date.now()}`,
          nombre: nuevaVenta.cliente_nombre,
          telefono: cleanPhone,
          fecha_registro: today,
          total_compras_monto: saleTotal,
          total_compras_count: 1,
          visitas_acumuladas: nextStickers,
          stickers_count: nextStickers,
          rewards_redeemed: nextRewards,
          ultima_fecha_compra: today
        };
        updatedClientes.push(newCli);
        upsertCustomerInSupabase(newCli);
      }

      // Los clientes se persisten únicamente en Supabase (sin localStorage PII)
    }

    setState(prev => ({
      ...prev,
          ventasRegistradas: [venta, ...(prev.ventasRegistradas || [])],
          clientes: updatedClientes
    }));

     // Sincronizar Venta en Supabase
    insertSaleInSupabase(venta);

    const sellosCiclo = finalStickersAfterSale % 10 === 0 ? 10 : finalStickersAfterSale % 10;
    if (rewardWasRedeemedNow) {
      pushNotification(
        '¡Premio redimido! El nuevo ciclo del cliente inicia con 1 sello activo',
        'success'
      );
    } else if (qualifiesForSticker) {
      pushNotification(
        `¡Venta registrada! El cliente sumó 1 sello por su compra y ahora tiene ${sellosCiclo}/10 sellos acumulados.`,
        'success'
      );
    } else {
      pushNotification(
        `Venta registrada. Compras menores a $${MIN_PURCHASE_FOR_STICKER.toLocaleString('es-CO')} no acumulan sello (el cliente mantiene ${sellosCiclo}/10 sellos).`,
        'info'
      );
    }
  };

  const handleUpdateVenta = (ventaActualizada: Venta) => {
    setState(prev => {
      const updatedVentas = (prev.ventasRegistradas || []).map(v =>
        v.id === ventaActualizada.id ? ventaActualizada : v
      );

      let updatedClientes = [...(prev.clientes || [])];
      if (ventaActualizada.cliente_telefono) {
        const cleanPhone = ventaActualizada.cliente_telefono.trim();
        const existingIdx = updatedClientes.findIndex(
          c => c.telefono.replace(/\D/g, '') === cleanPhone.replace(/\D/g, '') || c.telefono === cleanPhone
        );
        if (existingIdx >= 0 && ventaActualizada.cliente_nombre) {
          updatedClientes[existingIdx] = {
            ...updatedClientes[existingIdx],
            nombre: ventaActualizada.cliente_nombre
          };
          upsertCustomerInSupabase(updatedClientes[existingIdx]);
        }
      }

      pushNotification(`Venta ${ventaActualizada.id} actualizada correctamente por el Administrador.`, 'success');
      return {
        ...prev,
          ventasRegistradas: updatedVentas,
          clientes: updatedClientes
      };
    });

     // Sincronizar Edición de Venta en Supabase
    updateSaleInSupabase(ventaActualizada);
  };

  const handleAnularVenta = (ventaId: string, motivo: string) => {
    let anuladaVenta: Venta | null = null;
    setState(prev => {
      const targetVenta = (prev.ventasRegistradas || []).find(v => v.id === ventaId);
      if (!targetVenta) return prev;
      // Evitar doble anulación y doble descuento de sellos
      if (isSaleAnulada(targetVenta)) return prev;

      anuladaVenta = {
        ...targetVenta,
        estado: 'Anulada' as const,
        motivo_anulacion: motivo
      };

      const updatedVentas = (prev.ventasRegistradas || []).map(v => {
        if (v.id === ventaId) {
          return anuladaVenta!;
        }
        return v;
      });

      let stickerRemoved = false;
      let updatedClientes = [...(prev.clientes || [])];
      if (targetVenta.cliente_telefono || targetVenta.cliente_id) {
        const cleanPhone = (targetVenta.cliente_telefono || '').trim();
        const existingIdx = updatedClientes.findIndex(c =>
          saleBelongsToCliente(targetVenta, c) ||
          (cleanPhone && (c.telefono.replace(/\D/g, '') === cleanPhone.replace(/\D/g, '') || c.telefono === cleanPhone))
        );
        if (existingIdx >= 0) {
          const existing = updatedClientes[existingIdx];
          const prevStickers =
            existing.stickers_count !== undefined && existing.stickers_count !== null && Number(existing.stickers_count) > 0
              ? Number(existing.stickers_count)
              : Math.max(Number(existing.visitas_acumuladas ?? 0), 1);

          const hadEarnedSticker =
            targetVenta.cliente_earned_sticker !== undefined
              ? Boolean(targetVenta.cliente_earned_sticker)
              : saleQualifiesForSticker(targetVenta.total, targetVenta.fecha, 'Completada');

          let nextStickers = prevStickers;
          if (hadEarnedSticker) {
            nextStickers = Math.max(1, prevStickers - 1);
            stickerRemoved = nextStickers < prevStickers;
          }

          // Reconciliar también contra todas las ventas vigentes (cubre cualquier anulación previa)
          const draftCli: Cliente = {
            ...existing,
            total_compras_monto: Math.max(0, Number(existing.total_compras_monto || 0) - Number(targetVenta.total || 0)),
            total_compras_count: Math.max(0, Number(existing.total_compras_count || 0) - 1),
            stickers_count: nextStickers,
            visitas_acumuladas: nextStickers
          };
          const { cliente: reconciledCli } = reconcileCustomerStickersFromSales(draftCli, updatedVentas);
          if ((reconciledCli.stickers_count ?? nextStickers) < prevStickers) {
            stickerRemoved = true;
          }

          updatedClientes[existingIdx] = reconciledCli;
          upsertCustomerInSupabase(reconciledCli);
        }
      }

      pushNotification(
        stickerRemoved
          ? `Venta anulada por el Administrador. Se retiró el sello de fidelización asociado. Motivo: ${motivo}`
          : `Venta anulada por el Administrador. Motivo: ${motivo}`,
        'alert'
      );

      return {
        ...prev,
        ventasRegistradas: updatedVentas,
        clientes: updatedClientes
      };
    });

    if (anuladaVenta) {
      updateSaleInSupabase(anuladaVenta);
    }
  };

  // --- REINICIAR DATOS DEL SIMULADOR ---
  const handleResetData = async () => {
    const confirmed = await confirmDialog({
      title: 'Reiniciar datos locales',
      message: '¿Seguro que deseas reiniciar los datos de simulación? Se borrará todo el historial local.',
      confirmLabel: 'Reiniciar',
      tone: 'danger'
    });
    if (confirmed) {
      setActiveUserRole(null);
      setState({ usuarios: [], tareas: [], productos: [], ventas: [], fichajes: [], incidencias: [], anuncios: [], feedbacks: [], inventario: [], horarios: [], productosCatalogo: [], ventasRegistradas: [], alertasPanico: [], cuadresCaja: [], clientes: [] });
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F7F9FB] overflow-x-hidden text-slate-900 flex flex-col antialiased font-sans">
      <PushToastContainer toasts={activeToasts} onDismiss={handleDismissToast} />

      {/* HEADER SUPERIOR — DISEÑO LIMPIO Y AIREADO */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-30 w-full">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-3 pb-2.5 flex flex-col gap-2.5">
          {/* Fila superior centrada en móvil, integrada en escritorio */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            {/* Logo centrado en móvil, alineado a la izquierda en escritorio */}
            <div className="flex items-center justify-center sm:justify-start shrink-0">
              <Logo size="sm" />
              <h1 className="sr-only">COCCOLE FIT — Placer sin culpa</h1>
            </div>

            {/* Usuario a la izquierda + controles minimalistas y Cerrar sesión a la derecha */}
            <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-4 w-full sm:w-auto">
              <div className="flex flex-col text-left sm:text-right min-w-0">
                <span className="text-[15px] font-semibold text-slate-900 leading-tight truncate tracking-[-0.015em]">
                  {currentUser.nombre}
                </span>
                <span className="text-[12.5px] font-normal text-slate-400 leading-tight mt-0.5">
                  {currentUser.rol === 'admin' ? 'Administrador' : 'Staff'}
                </span>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <PWAInstallButton />
                <ThemeControls
                  colorTheme={colorTheme}
                  onSelectColorTheme={handleSelectColorTheme}
                  darkModePreference={darkModePreference}
                  effectiveDark={effectiveDark}
                  onChangeDarkModePreference={handleChangeDarkModePreference}
                />

                {/* Alarma sonora toggle (icono minimalista) */}
                <button
                  type="button"
                  onClick={() => {
                    setSoundEnabled(prev => !prev);
                    pushNotification(soundEnabled ? 'Alarma sonora desactivada.' : 'Alarma sonora activada.', 'info');
                  }}
                  aria-pressed={soundEnabled}
                  aria-label={soundEnabled ? 'Alarma sonora activa (clic para silenciar)' : 'Alarma sonora inactiva (clic para activar)'}
                  title={soundEnabled ? 'Alarma sonora activa (clic para silenciar)' : 'Alarma sonora inactiva (clic para activar)'}
                  className={`relative p-2 rounded-full active:scale-95 transition-all flex items-center justify-center cursor-pointer ${
                    soundEnabled
                      ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                      : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100/80'
                  }`}
                >
                  {soundEnabled ? (
                    <Bell className="w-[19px] h-[19px] stroke-[1.6]" />
                  ) : (
                    <BellOff className="w-[19px] h-[19px] stroke-[1.6]" />
                  )}
                </button>

                {/* Actualizar página */}
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 active:scale-95 rounded-full transition-all flex items-center justify-center cursor-pointer"
                  title="Actualizar página"
                  aria-label="Actualizar página"
                >
                  <RotateCw className="w-[19px] h-[19px] stroke-[1.6]" />
                </button>

                <span aria-hidden="true" className="h-5 w-px bg-slate-200/90 mx-1 sm:mx-1.5 shrink-0" />

                <button
                  id="btn-cerrar-sesion"
                  onClick={async (e) => {
                    e.preventDefault();
                    if (typeof (window as any).cerrarSesion === 'function') {
                      await (window as any).cerrarSesion();
                    } else {
                      await endSupabaseStaffSession();
                      clearStoredSessionKeys();
                      setActiveSession(null);
                      setActiveUserRole(null);
                      window.location.reload();
                    }
                  }}
                  className="px-1.5 sm:px-2 py-1.5 text-[13px] sm:text-[13.5px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Cerrar sesión
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Barra de pestañas principal con línea inferior limpia (solo visible si es Admin) */}
        {isAdminRole(currentUser.rol) && (
          <div className="border-t border-slate-100 bg-white w-full overflow-hidden">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 overflow-x-auto touch-pan-x scrollbar-none">
              <nav className="flex items-center gap-6 min-w-max flex-nowrap">
                {(
                  [
                    { id: 'ventas', domId: 'admin-tab-ventas', label: 'Ventas', isActive: activeTab === 'ventas', msg: 'Abriendo módulo de ventas y reportes históricos.' },
                    { id: 'gastos', domId: 'admin-tab-gastos', label: 'Gastos', isActive: activeTab === 'gastos', msg: 'Abriendo control de gastos del día.' },
                    { id: 'inventario', domId: 'admin-tab-inventario', label: 'Inventario', isActive: activeTab === 'inventario', msg: 'Accediendo al control de stock e inventario.' },
                    { id: 'tendencia', domId: 'admin-tab-tendencia', label: 'Tendencia', isActive: activeTab === 'tendencia', msg: 'Abriendo panel de tendencia y reportes visuales.' },
                    { id: 'financieros', domId: 'admin-tab-financieros', label: 'Financieros', isActive: activeTab === 'financieros', msg: 'Abriendo panel financiero y rentabilidad.' },
                    { id: 'productos', domId: 'admin-tab-productos', label: 'Ventas Sugeridas', isActive: activeTab === 'productos' || activeTab === 'anuncios', msg: 'Revisando el módulo de ventas sugeridas y comunicados.' },
                    { id: 'empleados', domId: 'admin-tab-empleados', label: 'Trabajadores', isActive: activeTab === 'empleados' || activeTab === 'horarios' || activeTab === 'calidad', msg: 'Visualizando nómina de trabajadores, horarios y fichajes.' },
                    { id: 'tareas', domId: 'admin-tab-tareas', label: 'Tareas Diarias', isActive: activeTab === 'tareas', msg: 'Ingresando al gestor de tareas diarias.' },
                    { id: 'escribir_hoy', domId: 'admin-tab-escribir-hoy', label: `Clientes para escribir hoy (${mensajesSugeridosHoy.length})`, isActive: activeTab === 'escribir_hoy', msg: 'Abriendo clientes para escribir hoy.' },
                    { id: 'marketing', domId: 'admin-tab-marketing', label: 'Marketing', isActive: activeTab === 'marketing', msg: 'Abriendo ideas de marketing.' }
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.id}
                    id={tab.domId}
                    type="button"
                    onClick={() => {
                      handleSelectTab(tab.id);
                      pushNotification(tab.msg, 'info');
                    }}
                    className={`relative py-3 text-[13.5px] sm:text-[14px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      tab.isActive
                        ? 'font-semibold text-[#4B9CD3]'
                        : 'font-medium text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#4B9CD3]"
                      />
                    )}
                  </button>
                ))}
              </nav>
            </div>
          </div>
        )}
      </header>

      {/* CUERPO PRINCIPAL */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6">
        {/* BANNER DE NOTIFICACIONES CRÍTICAS Y ALERTAS DE PÁNICO (STOCK CERO) */}
        {state.alertasPanico && state.alertasPanico.some(a => !a.atendida) && (
          <div id="panic-alerts-banner" className="w-full bg-white border border-red-300 rounded-[8px] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-red-200">
              <div>
                <h3 className="font-semibold text-red-700 text-sm">
                  Alerta crítica: stock cero
                </h3>
                <p className="text-xs text-slate-600 font-normal mt-0.5">
                  Se han agotado insumos críticos que detienen la preparación en la estación de comida. Atienda de inmediato.
                </p>
              </div>
              <span className="text-xs text-red-600 font-semibold shrink-0">
                Prioridad Alta
              </span>
            </div>

            <div className="divide-y divide-[#E2E8F0]">
              {state.alertasPanico.filter(a => !a.atendida).map(alerta => (
                <div key={alerta.id} className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:bg-red-50/35 transition-colors">
                   <div className="space-y-1">
                     <p className="text-xs font-bold text-slate-900">
                      Insumo Agotado: <span className="font-black text-red-600">{alerta.insumo_nombre}</span>
                    </p>
                     <p className="text-[11px] text-slate-500">
                      Reportado por: <strong>{alerta.usuario_nombre}</strong> a las <strong>{alerta.fecha_hora}</strong>
                    </p>
                  </div>
                  {currentUser.rol === 'admin' ? (
                    <button
                      type="button"
                      id={`resolve-panic-${alerta.id}`}
                      onClick={() => handleAtenderAlertaPanico(alerta.id)}
                      className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-1.5 px-4 rounded-lg transition-colors cursor-pointer text-center"
                    >
                      Atender / Reabastecer
                    </button>
                  ) : (
                     <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2.5 py-1 rounded-lg">
                      Esperando Administrador
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {isAdminRole(currentUser.rol) ? (
          <div className="w-full">
            <ErrorBoundary moduleName="Panel de Administración">
              <Suspense fallback={<PageLoadingFallback label="Cargando panel de administración..." />}>
                <AdminDashboard
                  isAdmin={isAdminRole(currentUser.rol)}
                  mensajesSugeridosHoy={mensajesSugeridosHoy}
                  cargandoMensajesHoy={cargandoMensajesHoy}
                  errorMensajesHoy={errorMensajesHoy}
                  onRefreshMensajesHoy={cargarMensajesSugeridosHoy}
                  onRemoveMensajeHoy={handleRemoveMensajeHoy}
                  ideasMarketing={ideasMarketing}
                  cargandoIdeasMarketing={cargandoIdeasMarketing}
                  errorIdeasMarketing={errorIdeasMarketing}
                  onRefreshIdeasMarketing={cargarIdeasMarketing}
                  onUpdateIdeaMarketingEstado={handleUpdateIdeaMarketingEstado}
                  openTabs={openTabs}
                  activeTab={activeTab}
                  setActiveTab={handleSelectTab}
                  onCloseTab={handleCloseTab}
                  rankingWeights={rankingWeights}
                  onUpdateRankingWeights={handleUpdateRankingWeights}
                  upsellRules={upsellRules}
                  onUpdateUpsellRules={handleUpdateUpsellRules}
                  usuarios={state.usuarios}
                  tareas={state.tareas}
                  productos={state.productos}
                  ventas={state.ventas}
                  fichajes={state.fichajes}
                  incidencias={state.incidencias}
                  anuncios={state.anuncios}
                  feedbacks={state.feedbacks || []}
                  inventario={state.inventario || []}
                  horarios={state.horarios || []}
                  productosCatalogo={state.productosCatalogo || []}
                  ventasRegistradas={state.ventasRegistradas || []}
                  cuadresCaja={state.cuadresCaja || []}
                  tarjetasRegalo={tarjetasRegalo}
                  onRedeemTarjetaRegalo={handleRedeemTarjetaRegalo}
                  alertasPanico={state.alertasPanico || []}
                  clientes={state.clientes || []}
                  onAddTarea={handleAddTarea}
                  onAddTareasBulk={handleAddTareasBulk}
                  onEditTarea={handleEditTarea}
                  onDeleteTarea={handleDeleteTarea}
                  onDeleteAllTareas={handleDeleteAllTareas}
                  onUpdateTaskOrders={handleUpdateTaskOrders}
                  onAddProducto={handleAddProducto}
                  onEditProducto={handleEditProducto}
                  onDeleteProducto={handleDeleteProducto}
                  onAddAnuncio={handleAddAnuncio}
                  onDeleteAnuncio={handleDeleteAnuncio}
                  onToggleAnuncioActivo={handleToggleAnuncioActivo}
                  onResolveIncidencia={handleResolveIncidencia}
                  onAddFeedback={handleAddFeedback}
                  onCreateUsuario={handleCreateUsuario}
                  onEditUsuario={handleEditUsuario}
                  onDeleteUsuario={handleDeleteUsuario}
                  onSaveInventarioItem={handleSaveInventarioItem}
                  onBulkSaveInventario={handleBulkSaveInventario}
                  onDeleteInventarioItem={handleDeleteInventarioItem}
                  onSaveTurno={handleSaveTurno}
                  onDeleteTurno={handleDeleteTurno}
                  onDeleteFichaje={handleDeleteFichaje}
                  onSaveProductoCatalogo={handleSaveProductoCatalogo}
                  onBulkSaveProductosCatalogo={handleBulkImportCatalog}
                  onDeleteProductoCatalogo={handleDeleteProductoCatalogo}
                  onDuplicarHorarios={handleDuplicarHorarios}
                  onUpdateVenta={handleUpdateVenta}
                  onAnularVenta={handleAnularVenta}
                  gastos={state.gastos || []}
                  onAddTarjetaRegalo={handleAddTarjetaRegalo}
                  onDeleteTarjetaRegalo={handleDeleteTarjetaRegalo}
                  onSaveGasto={handleSaveGasto}
                  onDeleteGasto={handleDeleteGasto}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        ) : (
          <div className="space-y-6 max-w-7xl mx-auto py-4">
            <ErrorBoundary moduleName="Estación de Trabajo">
              <Suspense fallback={<PageLoadingFallback label="Cargando estación de trabajo..." />}>
                <EmployeeWorkspace
                  empleado={currentUser}
                  usuarios={state.usuarios}
                  tareas={state.tareas}
                  productos={state.productos}
                  ventas={state.ventas}
                  fichajes={state.fichajes}
                  incidencias={state.incidencias}
                  anuncios={state.anuncios}
                  feedbacks={state.feedbacks || []}
                  inventario={state.inventario || []}
                  horarios={state.horarios || []}
                  productosCatalogo={state.productosCatalogo || []}
                  ventasRegistradas={state.ventasRegistradas || []}
                  cuadresCaja={state.cuadresCaja || []}
                  clientes={state.clientes || []}
                  posVentas={state.ventasRegistradas}
                  rankingWeights={rankingWeights}
                  upsellRules={upsellRules}
                  notifications={notifications}
                  onResolveIncidencia={handleResolveIncidencia}
                  onUpdateTareaEstado={handleUpdateTareaEstado}
                  onUpdateTaskOrders={handleUpdateTaskOrders}
                  onAddVentaSugerida={handleAddVentaSugerida}
                  onRegistrarFichaje={handleRegistrarFichaje}
                  onAddIncidencia={handleAddIncidencia}
                  onUpdateStock={handleUpdateStock}
                  onRegistrarVenta={handleRegistrarVenta}
                  onRegistrarCuadreCaja={handleRegistrarCuadreCaja}
                  onConfirmarLecturaAnuncio={handleConfirmarLecturaAnuncio}
                  gastos={state.gastos || []}
                  onSaveGasto={handleSaveGasto}
                  onDeleteGasto={handleDeleteGasto}
                  tarjetasRegalo={tarjetasRegalo}
                  onRedeemTarjetaRegalo={handleRedeemTarjetaRegalo}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-200/75 mt-10 py-6 text-center text-xs text-slate-400">
        <p className="font-medium text-slate-500">
          Coccole Fit © {new Date().getFullYear()} · Placer sin culpa
        </p>
      </footer>

      {/* Floating Powered by Prime G badge */}
      <PoweredByBadge />

    </div>
  );
}
