import type { Coupon } from './coupon';

/** The coupons the Christmas promo announces, in the order it shows them. */
export const PROMO_CODES = ['NAVIDAD10', 'PRIMERACOMPRA'] as const;

/** One coupon as the promo shows it: the code, the big "% OFF" and its small print. */
export interface PromoCoupon {
  code: string;
  /** "10% OFF", "$ 5.000 OFF". */
  headline: string;
  /** "Una vez por cliente", "En tu primera compra · compra mínima $ 50.000 · tope de descuento $ 10.000". */
  note: string;
}

const pesos = (cents: number) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(cents / 100);

/** Whether a buyer could use it right now (same checks as `couponDiscount`, minus the cart). */
function usableNow(c: Coupon, now: Date): boolean {
  if (!c.active) return false;
  if (c.expiresAt && now > c.expiresAt) return false;
  if (c.maxUses !== null && c.usedCount >= c.maxUses) return false;
  return true;
}

/**
 * The promo's coupons, written from their real settings in the admin: if one is
 * switched off, expires, runs out or changes its numbers, the promo follows by itself.
 */
export function promoCoupons(coupons: Coupon[], now: Date = new Date()): PromoCoupon[] {
  return PROMO_CODES.flatMap((code) => {
    const c = coupons.find((x) => x.code === code);
    if (!c || !usableNow(c, now)) return [];
    const headline = c.kind === 'percent' ? `${c.value}% OFF` : `${pesos(c.value)} OFF`;
    const note = [
      c.customerLimit === 'first_order' ? 'En tu primera compra' : c.customerLimit === 'once' ? 'Una vez por cliente' : null,
      // Spelled out: a bare "desde $X · hasta $Y" read as a price range, not as the coupon's rules.
      c.minSubtotalCents !== null ? `compra mínima ${pesos(c.minSubtotalCents)}` : null,
      c.kind === 'percent' && c.maxDiscountCents !== null ? `tope de descuento ${pesos(c.maxDiscountCents)}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    return [{ code: c.code, headline, note }];
  });
}
