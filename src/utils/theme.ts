export type ColorThemeId = 'azul' | 'magenta' | 'morado' | 'fucsia' | 'lila';
export type DarkModePreference = 'auto' | 'light' | 'dark';

export interface ColorThemeOption {
  id: ColorThemeId;
  label: string;
  primary: string;
  soft: string;
  border: string;
}

export const COLOR_THEMES: ColorThemeOption[] = [
  {
    id: 'magenta',
    label: 'Magenta',
    primary: '#C2185B',
    soft: '#FCE4EC',
    border: '#F48FB1'
  },
  {
    id: 'morado',
    label: 'Morado',
    primary: '#7C3AED',
    soft: '#F3E8FF',
    border: '#C4B5FD'
  },
  {
    id: 'fucsia',
    label: 'Fucsia',
    primary: '#D946EF',
    soft: '#FAE8FF',
    border: '#F0ABFC'
  },
  {
    id: 'lila',
    label: 'Lila',
    primary: '#9B72CF',
    soft: '#F5F0FF',
    border: '#D8C4F5'
  },
  {
    id: 'azul',
    label: 'Azul Original',
    primary: '#4B9CD3',
    soft: '#EBF5FB',
    border: '#AED6F1'
  }
];

const COLOR_THEME_STORAGE_KEY = 'coccole_color_theme';
const COLOR_THEME_TS_KEY = 'coccole_color_theme_ts';
const DARK_MODE_STORAGE_KEY = 'coccole_dark_mode';
const DARK_MODE_TS_KEY = 'coccole_dark_mode_ts';

const IDB_NAME = 'coccole_theme_prefs_db';
const IDB_STORE = 'prefs';
const IDB_KEY = 'current';
const CACHE_NAME = 'coccole-theme-prefs-v1';
const CACHE_KEY = '/__coccole_theme_prefs__';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 año

const VALID_COLOR_THEMES = new Set<ColorThemeId>(['azul', 'magenta', 'morado', 'fucsia', 'lila']);
const VALID_DARK_MODES = new Set<DarkModePreference>(['auto', 'light', 'dark']);

let memoryColorTheme: ColorThemeId | null = null;
let memoryDarkMode: DarkModePreference | null = null;

interface PersistedThemeRecord {
  colorTheme?: ColorThemeId;
  colorUpdatedAt?: number;
  darkModePreference?: DarkModePreference;
  darkUpdatedAt?: number;
}

function isValidColorTheme(val: unknown): val is ColorThemeId {
  return typeof val === 'string' && VALID_COLOR_THEMES.has(val as ColorThemeId);
}

function isValidDarkMode(val: unknown): val is DarkModePreference {
  return typeof val === 'string' && VALID_DARK_MODES.has(val as DarkModePreference);
}

function parseTimestamp(raw: string | null | undefined): number {
  if (!raw) return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function readCookie(name: string): string | null {
  try {
    if (typeof document === 'undefined' || !document.cookie) return null;
    const prefix = `${name}=`;
    const parts = document.cookie.split(';');
    for (let i = 0; i < parts.length; i++) {
      const item = parts[i].trim();
      if (item.startsWith(prefix)) {
        return decodeURIComponent(item.slice(prefix.length));
      }
    }
  } catch {
    // Ignore cookie read errors
  }
  return null;
}

function writeCookie(name: string, value: string): void {
  try {
    if (typeof document === 'undefined') return;
    const encoded = encodeURIComponent(value);
    const isHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    const inIframe = typeof window !== 'undefined' && window.self !== window.top;
    const base = `${name}=${encoded}; max-age=${COOKIE_MAX_AGE_SECONDS}; path=/`;

    if (isHttps && inIframe) {
      document.cookie = `${base}; SameSite=None; Secure`;
    } else if (isHttps) {
      document.cookie = `${base}; SameSite=Lax; Secure`;
    } else {
      document.cookie = `${base}; SameSite=Lax`;
    }
  } catch {
    // Ignore cookie write errors
  }
}

function safeReadLocalStorage(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteLocalStorage(key: string, value: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemoveLocalStorage(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore
  }
}

function safeReadSessionStorage(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteSessionStorage(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, value);
    }
  } catch {
    // Ignore
  }
}

function readSyncColorThemeEntry(): { value: ColorThemeId | null; ts: number } {
  const candidates: Array<{ value: ColorThemeId; ts: number; priority: number }> = [];

  const lsVal = safeReadLocalStorage(COLOR_THEME_STORAGE_KEY);
  if (isValidColorTheme(lsVal)) {
    candidates.push({
      value: lsVal,
      ts: parseTimestamp(safeReadLocalStorage(COLOR_THEME_TS_KEY)),
      priority: 3
    });
  }

  const cookieVal = readCookie(COLOR_THEME_STORAGE_KEY);
  if (isValidColorTheme(cookieVal)) {
    candidates.push({
      value: cookieVal,
      ts: parseTimestamp(readCookie(COLOR_THEME_TS_KEY)),
      priority: 2
    });
  }

  const ssVal = safeReadSessionStorage(COLOR_THEME_STORAGE_KEY);
  if (isValidColorTheme(ssVal)) {
    candidates.push({
      value: ssVal,
      ts: parseTimestamp(safeReadSessionStorage(COLOR_THEME_TS_KEY)),
      priority: 1
    });
  }

  if (candidates.length === 0) {
    return { value: null, ts: 0 };
  }

  candidates.sort((a, b) => (b.ts !== a.ts ? b.ts - a.ts : b.priority - a.priority));
  return { value: candidates[0].value, ts: candidates[0].ts };
}

function readSyncDarkModeEntry(): { value: DarkModePreference | null; ts: number } {
  const candidates: Array<{ value: DarkModePreference; ts: number; priority: number }> = [];

  const lsVal = safeReadLocalStorage(DARK_MODE_STORAGE_KEY);
  if (isValidDarkMode(lsVal)) {
    candidates.push({
      value: lsVal,
      ts: parseTimestamp(safeReadLocalStorage(DARK_MODE_TS_KEY)),
      priority: 3
    });
  }

  const cookieVal = readCookie(DARK_MODE_STORAGE_KEY);
  if (isValidDarkMode(cookieVal)) {
    candidates.push({
      value: cookieVal,
      ts: parseTimestamp(readCookie(DARK_MODE_TS_KEY)),
      priority: 2
    });
  }

  const ssVal = safeReadSessionStorage(DARK_MODE_STORAGE_KEY);
  if (isValidDarkMode(ssVal)) {
    candidates.push({
      value: ssVal,
      ts: parseTimestamp(safeReadSessionStorage(DARK_MODE_TS_KEY)),
      priority: 1
    });
  }

  if (candidates.length === 0) {
    return { value: null, ts: 0 };
  }

  candidates.sort((a, b) => (b.ts !== a.ts ? b.ts - a.ts : b.priority - a.priority));
  return { value: candidates[0].value, ts: candidates[0].ts };
}

function writeSyncColorTheme(theme: ColorThemeId, ts: number): void {
  const tsStr = String(ts);
  const wroteLs =
    safeWriteLocalStorage(COLOR_THEME_STORAGE_KEY, theme) &&
    safeWriteLocalStorage(COLOR_THEME_TS_KEY, tsStr);
  if (!wroteLs) {
    // Evitar dejar un valor obsoleto en localStorage si se alcanzó la cuota
    safeRemoveLocalStorage(COLOR_THEME_STORAGE_KEY);
    safeRemoveLocalStorage(COLOR_THEME_TS_KEY);
  }
  writeCookie(COLOR_THEME_STORAGE_KEY, theme);
  writeCookie(COLOR_THEME_TS_KEY, tsStr);
  safeWriteSessionStorage(COLOR_THEME_STORAGE_KEY, theme);
  safeWriteSessionStorage(COLOR_THEME_TS_KEY, tsStr);
}

function writeSyncDarkMode(pref: DarkModePreference, ts: number): void {
  const tsStr = String(ts);
  const wroteLs =
    safeWriteLocalStorage(DARK_MODE_STORAGE_KEY, pref) &&
    safeWriteLocalStorage(DARK_MODE_TS_KEY, tsStr);
  if (!wroteLs) {
    safeRemoveLocalStorage(DARK_MODE_STORAGE_KEY);
    safeRemoveLocalStorage(DARK_MODE_TS_KEY);
  }
  writeCookie(DARK_MODE_STORAGE_KEY, pref);
  writeCookie(DARK_MODE_TS_KEY, tsStr);
  safeWriteSessionStorage(DARK_MODE_STORAGE_KEY, pref);
  safeWriteSessionStorage(DARK_MODE_TS_KEY, tsStr);
}

function openPrefsDB(): Promise<IDBDatabase | null> {
  return new Promise(resolve => {
    try {
      if (typeof window === 'undefined' || !window.indexedDB) {
        resolve(null);
        return;
      }
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readFromIndexedDB(): Promise<PersistedThemeRecord | null> {
  try {
    const db = await openPrefsDB();
    if (!db) return null;
    return await new Promise(resolve => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const getReq = store.get(IDB_KEY);
        getReq.onsuccess = () => {
          db.close();
          const val = getReq.result;
          resolve(val && typeof val === 'object' ? (val as PersistedThemeRecord) : null);
        };
        getReq.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch {
        db.close();
        resolve(null);
      }
    });
  } catch {
    return null;
  }
}

async function writeToIndexedDB(patch: PersistedThemeRecord): Promise<void> {
  try {
    const existing = (await readFromIndexedDB()) || {};
    const merged: PersistedThemeRecord = { ...existing, ...patch };
    const db = await openPrefsDB();
    if (!db) return;
    await new Promise<void>(resolve => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(merged, IDB_KEY);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      } catch {
        db.close();
        resolve();
      }
    });
  } catch {
    // Ignore IndexedDB errors
  }
}

async function readFromCacheStorage(): Promise<PersistedThemeRecord | null> {
  try {
    if (typeof window === 'undefined' || !('caches' in window)) return null;
    const cache = await window.caches.open(CACHE_NAME);
    const res = await cache.match(CACHE_KEY);
    if (!res) return null;
    const data = await res.json();
    return data && typeof data === 'object' ? (data as PersistedThemeRecord) : null;
  } catch {
    return null;
  }
}

async function writeToCacheStorage(patch: PersistedThemeRecord): Promise<void> {
  try {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    const existing = (await readFromCacheStorage()) || {};
    const merged: PersistedThemeRecord = { ...existing, ...patch };
    const cache = await window.caches.open(CACHE_NAME);
    await cache.put(
      CACHE_KEY,
      new Response(JSON.stringify(merged), {
        headers: { 'Content-Type': 'application/json' }
      })
    );
  } catch {
    // Ignore Cache Storage errors
  }
}

export function getSavedColorTheme(): ColorThemeId {
  const entry = readSyncColorThemeEntry();
  if (entry.value) {
    memoryColorTheme = entry.value;
    // Asegurar sincronización entre localStorage y cookie si uno de los dos faltaba
    if (!safeReadLocalStorage(COLOR_THEME_STORAGE_KEY)) {
      safeWriteLocalStorage(COLOR_THEME_STORAGE_KEY, entry.value);
      if (entry.ts > 0) safeWriteLocalStorage(COLOR_THEME_TS_KEY, String(entry.ts));
    }
    if (!readCookie(COLOR_THEME_STORAGE_KEY)) {
      writeCookie(COLOR_THEME_STORAGE_KEY, entry.value);
      if (entry.ts > 0) writeCookie(COLOR_THEME_TS_KEY, String(entry.ts));
    }
    return entry.value;
  }
  return memoryColorTheme || 'azul';
}

export function saveColorTheme(theme: ColorThemeId): void {
  if (!isValidColorTheme(theme)) return;
  memoryColorTheme = theme;
  const now = Date.now();
  writeSyncColorTheme(theme, now);
  const patch: PersistedThemeRecord = { colorTheme: theme, colorUpdatedAt: now };
  void writeToIndexedDB(patch);
  void writeToCacheStorage(patch);
}

export function getSavedDarkModePreference(): DarkModePreference {
  const entry = readSyncDarkModeEntry();
  if (entry.value) {
    memoryDarkMode = entry.value;
    if (!safeReadLocalStorage(DARK_MODE_STORAGE_KEY)) {
      safeWriteLocalStorage(DARK_MODE_STORAGE_KEY, entry.value);
      if (entry.ts > 0) safeWriteLocalStorage(DARK_MODE_TS_KEY, String(entry.ts));
    }
    if (!readCookie(DARK_MODE_STORAGE_KEY)) {
      writeCookie(DARK_MODE_STORAGE_KEY, entry.value);
      if (entry.ts > 0) writeCookie(DARK_MODE_TS_KEY, String(entry.ts));
    }
    return entry.value;
  }
  // Predeterminado: Modo Dark Automático
  return memoryDarkMode || 'auto';
}

export function saveDarkModePreference(pref: DarkModePreference): void {
  if (!isValidDarkMode(pref)) return;
  memoryDarkMode = pref;
  const now = Date.now();
  writeSyncDarkMode(pref, now);
  const patch: PersistedThemeRecord = { darkModePreference: pref, darkUpdatedAt: now };
  void writeToIndexedDB(patch);
  void writeToCacheStorage(patch);
}

/**
 * Hidrata las preferencias de tema desde IndexedDB y Cache Storage al iniciar la app.
 * Recupera el color elegido incluso si localStorage/cookies fueron limpiados o llenados
 * al cerrar la app (ej. iOS Safari / PWA).
 */
export async function hydrateThemePreferences(): Promise<{
  colorTheme: ColorThemeId;
  darkModePreference: DarkModePreference;
  recoveredColor: boolean;
  recoveredDark: boolean;
}> {
  const syncColor = readSyncColorThemeEntry();
  const syncDark = readSyncDarkModeEntry();

  const [idbRec, cacheRec] = await Promise.all([readFromIndexedDB(), readFromCacheStorage()]);

  // Resolver el color más reciente entre todos los almacenamientos durables
  let bestColor: ColorThemeId | null = syncColor.value;
  let bestColorTs = syncColor.ts;
  let recoveredColor = false;

  for (const rec of [idbRec, cacheRec]) {
    if (rec && isValidColorTheme(rec.colorTheme)) {
      const recTs = typeof rec.colorUpdatedAt === 'number' ? rec.colorUpdatedAt : 0;
      if (bestColor === null || recTs > bestColorTs) {
        bestColor = rec.colorTheme;
        bestColorTs = recTs;
        recoveredColor = true;
      }
    }
  }

  let bestDark: DarkModePreference | null = syncDark.value;
  let bestDarkTs = syncDark.ts;
  let recoveredDark = false;

  for (const rec of [idbRec, cacheRec]) {
    if (rec && isValidDarkMode(rec.darkModePreference)) {
      const recTs = typeof rec.darkUpdatedAt === 'number' ? rec.darkUpdatedAt : 0;
      if (bestDark === null || recTs > bestDarkTs) {
        bestDark = rec.darkModePreference;
        bestDarkTs = recTs;
        recoveredDark = true;
      }
    }
  }

  const finalColor: ColorThemeId = bestColor || memoryColorTheme || 'azul';
  const finalDark: DarkModePreference = bestDark || memoryDarkMode || 'auto';
  if (bestColor) memoryColorTheme = bestColor;
  if (bestDark) memoryDarkMode = bestDark;

  // Respaldar en todas las capas para máxima persistencia
  if (bestColor) {
    const ts = bestColorTs || Date.now();
    if (recoveredColor || !safeReadLocalStorage(COLOR_THEME_STORAGE_KEY)) {
      writeSyncColorTheme(bestColor, ts);
    }
    if (!idbRec?.colorTheme || idbRec.colorTheme !== bestColor) {
      void writeToIndexedDB({ colorTheme: bestColor, colorUpdatedAt: ts });
    }
    if (!cacheRec?.colorTheme || cacheRec.colorTheme !== bestColor) {
      void writeToCacheStorage({ colorTheme: bestColor, colorUpdatedAt: ts });
    }
  }

  if (bestDark) {
    const ts = bestDarkTs || Date.now();
    if (recoveredDark || !safeReadLocalStorage(DARK_MODE_STORAGE_KEY)) {
      writeSyncDarkMode(bestDark, ts);
    }
    if (!idbRec?.darkModePreference || idbRec.darkModePreference !== bestDark) {
      void writeToIndexedDB({ darkModePreference: bestDark, darkUpdatedAt: ts });
    }
    if (!cacheRec?.darkModePreference || cacheRec.darkModePreference !== bestDark) {
      void writeToCacheStorage({ darkModePreference: bestDark, darkUpdatedAt: ts });
    }
  }

  return {
    colorTheme: finalColor,
    darkModePreference: finalDark,
    recoveredColor: recoveredColor && finalColor !== (syncColor.value || 'azul'),
    recoveredDark: recoveredDark && finalDark !== (syncDark.value || 'auto')
  };
}

/**
 * Determina si es horario nocturno (6:00 PM a 5:59 AM hora Colombia)
 * para activar el modo oscuro automáticamente además de respetar el sistema.
 */
export function isAutomaticNightTime(): boolean {
  try {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Bogota',
      hour: 'numeric',
      hour12: false
    }).format(new Date());
    const hour = Number(hourStr);
    if (!Number.isNaN(hour)) {
      return hour >= 18 || hour < 6;
    }
  } catch {
    // Fallback a hora local del dispositivo
  }
  const localHour = new Date().getHours();
  return localHour >= 18 || localHour < 6;
}

export function isSystemDarkPreferred(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveEffectiveDarkMode(pref: DarkModePreference): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  // Modo Automático: se activa si el sistema está en modo oscuro O es de noche (6 PM - 6 AM)
  return isSystemDarkPreferred() || isAutomaticNightTime();
}

export function applyThemeToDocument(colorTheme: ColorThemeId, isDark: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', colorTheme);
  root.classList.toggle('dark', isDark);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    if (isDark) {
      metaTheme.setAttribute('content', '#0F111A');
    } else {
      const option = COLOR_THEMES.find(t => t.id === colorTheme);
      metaTheme.setAttribute('content', option?.primary || '#4B9CD3');
    }
  }
}
