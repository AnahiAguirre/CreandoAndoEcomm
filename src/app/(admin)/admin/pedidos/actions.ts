'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireAdmin } from '@/lib/auth-guards';
import { container } from '@/lib/container';

/**
 * Tries again to register an order's shipment with Correo Argentino. The outcome
 * (created or failed, with the reason) is stored on the order and shown in the list.
 */
/**
 * The bank transfer for this order arrived: mark it paid. Takes the stock, counts the
 * coupon and starts the shipment, exactly as a Mercado Pago approval would.
 */
export async function markTransferPaid(orderId: string): Promise<void> {
  await requireAdmin();
  await container.payments.confirm.markTransferPaid(z.string().min(1).parse(orderId));
  revalidatePath('/admin/pedidos');
}

export async function retryShipment(orderId: string): Promise<void> {
  await requireAdmin();
  await container.shipOrder.retry(z.string().min(1).parse(orderId));
  revalidatePath('/admin/pedidos');
}
