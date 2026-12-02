import { z } from 'zod';

import type { Cents } from '@/domain/shared/money';

/**
 * How a buyer pays. `mercadopago`: the hosted checkout, confirmed by Mercado Pago.
 * `transferencia`: a bank transfer arranged by WhatsApp and confirmed by the admin
 * ("Marcar como pagado"); it gets TRANSFER_DISCOUNT_PERCENT off.
 */
export const PAYMENT_METHODS = ['mercadopago', 'transferencia'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const paymentMethodSchema = z.enum(PAYMENT_METHODS).default('mercadopago');

export const TRANSFER_DISCOUNT_PERCENT = 10;

/**
 * The transfer discount on what the products cost after any coupon (never on
 * shipping). Rounded down to the centavo, like the coupons.
 */
export function transferDiscount(productsAfterCouponCents: Cents): Cents {
  return Math.floor((Math.max(0, productsAfterCouponCents) * TRANSFER_DISCOUNT_PERCENT) / 100);
}
