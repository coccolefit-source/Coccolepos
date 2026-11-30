import { Cliente, Venta } from '../types';

/**
 * Monto mínimo en COP para que una compra otorgue 1 sello del programa de fidelización.
 * Aplica de ahora en adelante a partir de MIN_STICKER_RULE_EFFECTIVE_DATE.
 */
export const MIN_PURCHASE_FOR_STICKER = 13000;
export const MIN_STICKER_RULE_EFFECTIVE_DATE = '2026-11-28';

const normalizePhoneDigits = (raw?: string): string => (raw || '').replace(/\D/g, '');

export function isSaleAnulada(venta?: Pick<Venta, 'estado'> | null): boolean {
  return String(venta?.estado || '').trim().toLowerCase() === 'anulada';
}

/**
 * Determina si una venta otorga sello de fidelización:
 * - Las ventas anuladas NUNCA otorgan sello.
 * - A partir de 2026-11-28 (o para ventas nuevas sin fecha explícita), el total debe ser >= $13.000.
 * - Para ventas completadas anteriores a la entrada en vigencia de la regla, se respeta su sello histórico.
 */
export function saleQualifiesForSticker(
  total: number,
  fecha?: string,
  estado?: string
): boolean {
  if (String(estado || '').trim().toLowerCase() === 'anulada') {
    return false;
  }
  const amount = Number(total || 0);
  if (fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha.trim()) && fecha.trim() < MIN_STICKER_RULE_EFFECTIVE_DATE) {
    return amount > 0;
  }
  return amount >= MIN_PURCHASE_FOR_STICKER;
}

export function getCycleStickers(rawStickers: number): number {
  const safe = Math.max(1, Math.round(Number(rawStickers) || 1));
  if (safe >= 10 && safe % 10 === 0) return 10;
  if (safe > 10) return safe % 10;
  return safe;
}

export interface LoyaltyAfterSaleResult {
  qualifiesForSticker: boolean;
  nextStickers: number;
  nextRewards: number;
  rewardRedeemedNow: boolean;
  nextStickersCycle: number;
}

/**
 * Calcula los sellos y premios de un cliente tras registrar una nueva venta en caja.
 * Si la venta es menor a $13.000, NO suma sello ni reinicia el ciclo.
 */
export function calculateLoyaltyAfterSale(
  prevStickersRaw: number,
  prevRewardsRaw: number,
  saleTotal: number
): LoyaltyAfterSaleResult {
  const prevStickers = Math.max(1, Number(prevStickersRaw || 1));
  const prevRewards = Math.max(0, Number(prevRewardsRaw || 0));
  const qualifiesForSticker = Number(saleTotal || 0) >= MIN_PURCHASE_FOR_STICKER;

  if (!qualifiesForSticker) {
    return {
      qualifiesForSticker: false,
      nextStickers: prevStickers,
      nextRewards: prevRewards,
      rewardRedeemedNow: false,
      nextStickersCycle: getCycleStickers(prevStickers)
    };
  }

  const shouldResetCycle = prevStickers >= 10;
  const nextStickers = shouldResetCycle ? 1 : prevStickers + 1;
  const nextRewards = shouldResetCycle ? prevRewards + 1 : prevRewards;

  return {
    qualifiesForSticker: true,
    nextStickers,
    nextRewards,
    rewardRedeemedNow: shouldResetCycle,
    nextStickersCycle: getCycleStickers(nextStickers)
  };
}

export function saleBelongsToCliente(venta: Venta, cliente: Cliente): boolean {
  if (venta.cliente_id && cliente.id && venta.cliente_id === cliente.id) {
    return true;
  }
  const cliDigits = normalizePhoneDigits(cliente.telefono);
  const saleDigits = normalizePhoneDigits(venta.cliente_telefono);
  if (cliDigits.length >= 7 && saleDigits.length >= 7) {
    if (saleDigits === cliDigits || saleDigits.endsWith(cliDigits) || cliDigits.endsWith(saleDigits)) {
      return true;
    }
  }
  const cliTrimmed = (cliente.telefono || '').trim();
  const saleTrimmed = (venta.cliente_telefono || '').trim();
  if (cliTrimmed && saleTrimmed && cliTrimmed === saleTrimmed) {
    return true;
  }
  return false;
}

/**
 * Reconcilia de forma idempotente los sellos de un cliente cuando existen ventas anuladas
 * cuyo sello aún quedaba sumado en customers.stickers_count.
 * Nunca descuenta sellos a clientes sin ventas anuladas.
 */
export function reconcileCustomerStickersFromSales(
  cliente: Cliente,
  allSales: Venta[]
): { cliente: Cliente; changed: boolean } {
  if (!allSales || allSales.length === 0) {
    return { cliente, changed: false };
  }

  const clientSales = allSales.filter(v => saleBelongsToCliente(v, cliente));
  if (clientSales.length === 0) {
    return { cliente, changed: false };
  }

  const voidedSales = clientSales.filter(v => isSaleAnulada(v));
  if (voidedSales.length === 0) {
    return { cliente, changed: false };
  }

  const activeSales = clientSales.filter(v => !isSaleAnulada(v));
  const qualifyingActiveCount = activeSales.filter(v =>
    saleQualifiesForSticker(v.total, v.fecha, v.estado)
  ).length;

  const rewardsRedeemed = Math.max(0, Number(cliente.rewards_redeemed ?? 0));
  const expectedStickers = Math.max(
    1,
    Math.min(10, 1 + qualifyingActiveCount - rewardsRedeemed * 9)
  );

  const currentStoredStickers =
    cliente.stickers_count !== undefined && cliente.stickers_count !== null && Number(cliente.stickers_count) > 0
      ? Number(cliente.stickers_count)
      : Math.max(Number(cliente.visitas_acumuladas ?? 0), 1);

  const activeMonto = activeSales.reduce((sum, v) => sum + (Number(v.total) || 0), 0);
  const activeCount = activeSales.length;

  const needsStickerFix = currentStoredStickers > expectedStickers;
  const needsMetricsFix =
    Number(cliente.total_compras_count || 0) > activeCount ||
    Number(cliente.total_compras_monto || 0) > activeMonto + 1;

  if (!needsStickerFix && !needsMetricsFix) {
    return { cliente, changed: false };
  }

  const nextStickers = needsStickerFix ? expectedStickers : currentStoredStickers;
  return {
    changed: true,
    cliente: {
      ...cliente,
      stickers_count: nextStickers,
      visitas_acumuladas: nextStickers,
      total_compras_count: Math.min(Number(cliente.total_compras_count || activeCount), activeCount),
      total_compras_monto: Math.min(Number(cliente.total_compras_monto || activeMonto), activeMonto)
    }
  };
}
