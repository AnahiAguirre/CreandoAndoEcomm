import { describe, expect, it } from 'vitest';

import { promoCoupons } from '@/domain/coupons/promo';

import { buildCoupon } from '../../helpers/fakes';

const now = new Date('2026-12-10T12:00:00-03:00');

describe('promoCoupons', () => {
  it('writes each coupon from its real settings, in the promo order', () => {
    const coupons = [
      buildCoupon({
        code: 'PRIMERACOMPRA',
        value: 25,
        maxDiscountCents: 1_000_000,
        minSubtotalCents: 5_000_000,
        customerLimit: 'first_order',
      }),
      buildCoupon({ code: 'NAVIDAD10', value: 10, customerLimit: 'once' }),
      buildCoupon({ code: 'OTRO', value: 50 }),
    ];
    const promo = promoCoupons(coupons, now);
    expect(promo.map((p) => [p.code, p.headline])).toEqual([
      ['NAVIDAD10', '10% OFF'],
      ['PRIMERACOMPRA', '25% OFF'],
    ]);
    expect(promo[0].note).toBe('Una vez por cliente');
    expect(promo[1].note).toMatch(/^En tu primera compra · compra mínima \$\s?50\.000 · tope de descuento \$\s?10\.000$/);
  });

  it('leaves out a coupon that is off, expired, used up or missing', () => {
    expect(promoCoupons([buildCoupon({ code: 'NAVIDAD10', active: false })], now)).toEqual([]);
    expect(promoCoupons([buildCoupon({ code: 'NAVIDAD10', expiresAt: new Date('2026-12-01') })], now)).toEqual([]);
    expect(promoCoupons([buildCoupon({ code: 'NAVIDAD10', maxUses: 3, usedCount: 3 })], now)).toEqual([]);
    expect(promoCoupons([], now)).toEqual([]);
  });
});
