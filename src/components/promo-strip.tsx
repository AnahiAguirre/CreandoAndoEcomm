import Link from 'next/link';

import type { PromoCoupon } from '@/domain/coupons/promo';

import { CATALOG_LINKS } from './nav-links';

/** One message of the band: the coupon's discount and its code in a thin outlined pill. */
function Message({ coupon }: { coupon: PromoCoupon }) {
  return (
    <span className="flex items-center gap-2.5 whitespace-nowrap">
      <span>{coupon.headline}</span>
      <span className="rounded-full border border-rojo-vivo px-2.5 py-0.5 font-mono text-[11px] tracking-[0.08em] text-fondo">
        {coupon.code}
      </span>
      {coupon.note && <span className="normal-case tracking-normal text-fondo/75">{coupon.note}</span>}
    </span>
  );
}

/** One full lap of the band: the title, then each coupon, a small star between them. */
function Lap({ coupons }: { coupons: PromoCoupon[] }) {
  const parts = ['Especial Navidad', ...coupons];
  return (
    <>
      {parts.map((p, i) => (
        <span key={typeof p === 'string' ? p : p.code} className="flex items-center gap-8 pr-8">
          {typeof p === 'string' ? <span className="font-bold">{p}</span> : <Message coupon={p} />}
          {/* Red stars: the one Christmas red on the ink band. */}
          {i < parts.length && (
            <span aria-hidden="true" className="text-[10px] text-rojo-vivo">
              ✦
            </span>
          )}
        </span>
      ))}
    </>
  );
}

/**
 * The thin ink band over the header in the Christmas season: the promo's coupon codes
 * glide by on every page (.promo-marquee in globals.css: it pauses on hover and stands
 * still with reduced motion). Scrolls away with the page; the header below stays sticky.
 */
export function PromoStrip({ coupons }: { coupons: PromoCoupon[] }) {
  if (coupons.length === 0) return null;
  const summary = `Especial Navidad: ${coupons.map((c) => `${c.code}, ${c.headline}`).join('; ')}`;
  return (
    <Link
      href={CATALOG_LINKS.especialNavidad}
      aria-label={summary}
      // Ink and gold: the shop's own text color with its yellow, so the band stands out without shouting.
      // promo-glitter: a very soft gold glitter over the ink (globals.css).
      className="promo-glitter block overflow-hidden bg-tinta-soft text-fondo hover:text-fondo"
    >
      {/* Two identical laps side by side: the track moves left by one lap and loops without a seam. */}
      <div aria-hidden="true" className="promo-marquee flex w-max items-center py-2 text-[12px] font-semibold uppercase tracking-[0.18em]">
        <Lap coupons={coupons} />
        <Lap coupons={coupons} />
        <Lap coupons={coupons} />
        <Lap coupons={coupons} />
      </div>
    </Link>
  );
}
