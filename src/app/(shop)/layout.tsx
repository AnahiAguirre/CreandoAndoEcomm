import { CartProvider } from '@/components/cart/cart-provider';
import { CartToast } from '@/components/cart/cart-toast';
import { PromoStrip } from '@/components/promo-strip';
import { type PromoCoupon, promoCoupons } from '@/domain/coupons/promo';
import { container } from '@/lib/container';
import { isChristmasSeason } from '@/lib/season';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { WhatsAppButton } from '@/components/whatsapp-button';

/**
 * No width constraint here on purpose: the home page runs full-bleed sections
 * with alternating backgrounds. Each page brings its own container.
 */
/** The Christmas promo's coupons, or none out of season. Never takes the shop down if the lookup fails. */
async function seasonPromo(): Promise<PromoCoupon[]> {
  if (!isChristmasSeason()) return [];
  try {
    return promoCoupons(await container.coupons.list());
  } catch (err) {
    console.error('[promo] no se pudieron leer los cupones', err);
    return [];
  }
}

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const promo = await seasonPromo();
  return (
    <CartProvider>
      <PromoStrip coupons={promo} />
      <SiteHeader />
      <main className="tienda">{children}</main>
      <SiteFooter />
      <CartToast />
      <WhatsAppButton />
    </CartProvider>
  );
}
