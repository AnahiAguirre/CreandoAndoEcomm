import { relations } from 'drizzle-orm';
import { boolean, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { ORDER_STATUSES, type ShippingDetails } from '@/domain/orders/order';
import { PAYMENT_METHODS } from '@/domain/orders/payment';

import { users } from './auth';
import { productKind, products } from './products';

export const orderStatus = pgEnum('order_status', ORDER_STATUSES);
export const paymentMethod = pgEnum('payment_method', PAYMENT_METHODS);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // Orders outlive accounts: deleting a user keeps the sale on record.
    userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
    email: text('email').notNull(),
    status: orderStatus('status').notNull().default('pending'),
    subtotalCents: integer('subtotal_cents').notNull(),
    shippingCents: integer('shipping_cents').notNull().default(0),
    // Coupon: a copy of its code (no FK: deleting a coupon must not touch past sales).
    discountCents: integer('discount_cents').notNull().default(0),
    couponCode: text('coupon_code'),
    // How it's paid. A transfer is confirmed by the admin, not by Mercado Pago.
    paymentMethod: paymentMethod('payment_method').notNull().default('mercadopago'),
    transferDiscountCents: integer('transfer_discount_cents').notNull().default(0),
    totalCents: integer('total_cents').notNull(),
    // Null for digital-only orders.
    shipping: jsonb('shipping').$type<ShippingDetails>(),
    // Mercado Pago's payment id. Unique: one payment can settle only one order.
    mpPaymentId: text('mp_payment_id').unique(),
    needsStockReview: boolean('needs_stock_review').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
  },
  (t) => [index('orders_user_idx').on(t.userId), index('orders_created_idx').on(t.createdAt)],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    // The product may be deleted later; the line keeps its own copy of what was sold.
    productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    kind: productKind('kind').notNull(),
    unitPriceCents: integer('unit_price_cents').notNull(),
    quantity: integer('quantity').notNull(),
  },
  (t) => [index('order_items_order_idx').on(t.orderId)],
);

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));
