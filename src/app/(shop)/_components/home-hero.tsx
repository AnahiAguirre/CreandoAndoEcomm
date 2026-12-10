'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { BuyNowButton } from '@/components/cart/buy-now-button';
import { TrainTrack } from '@/components/train-track';
import type { CartProductPublic } from '@/components/cart/types';
import type { PromoCoupon } from '@/domain/coupons/promo';
import { formatPrice } from '@/lib/format';


/** One toy of the carousel, from the catalog. */
export interface HeroSlide {
  product: CartProductPublic;
  /** Its description, already cut to its first whole sentence. */
  desc: string;
  /** Its photo, or the home's own drawing for it. */
  img: string;
  /** A short tag over the name, e.g. "Especial Navidad": the seasonal hook. */
  badge?: string;
}

/** A slide that sells an offer instead of a toy: the season's coupons, drawn as tickets. */
export interface PromoSlide {
  badge: string;
  title: string;
  desc: string;
  coupons: PromoCoupon[];
  cta: { label: string; href: string };
}

export type HeroItem = ({ kind: 'product' } & HeroSlide) | ({ kind: 'promo' } & PromoSlide);

const keyOf = (s: HeroItem) => (s.kind === 'product' ? s.product.id : 'promo');
const nameOf = (s: HeroItem) => (s.kind === 'product' ? s.product.name : s.title);

/** The seasonal tag: ink and gold like the promo band, so it reads as an offer, not as a category. */
function SlideBadge({ text }: { text: string }) {
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-tinta-soft px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-fondo">
      <span aria-hidden="true" className="text-rojo-vivo">
        ✦
      </span>
      {text}
    </span>
  );
}

/** One coupon as a ticket: the discount big, its small print under it, and the code on the stub. */
function CouponTicket({ coupon }: { coupon: PromoCoupon }) {
  return (
    <div className="flex w-full items-stretch overflow-hidden rounded-2xl bg-white text-left text-tinta shadow-[0_18px_40px_-24px_rgb(26_23_20/0.6)]">
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-5 py-4">
        <span className="font-display text-[28px] font-extrabold leading-none text-rojo md:text-[34px]">{coupon.headline}</span>
        {coupon.note && <span className="text-xs leading-snug text-tinta-soft md:text-[13px]">{coupon.note}</span>}
      </div>
      <div className="flex shrink-0 flex-col items-center justify-center gap-0.5 border-l-2 border-dashed border-rojo/60 px-4 md:px-5">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-tinta-soft">Cupón</span>
        <span className="font-mono text-[15px] font-bold tracking-wide md:text-lg">{coupon.code}</span>
      </div>
    </div>
  );
}

/** The promo's picture: the coupon tickets on an ink card, red as the accent (like the lights). */
function PromoVisual({ promo, large }: { promo: PromoSlide; large?: boolean }) {
  return (
    <div className={`relative flex h-full w-full flex-col justify-center gap-3 bg-tinta-soft ${large ? 'gap-4 p-[9%]' : 'p-4'}`}>
      <p className={`text-center font-display font-extrabold uppercase tracking-[0.14em] text-fondo ${large ? 'text-lg' : 'text-[13px]'}`}>
        <span aria-hidden="true" className="text-rojo-vivo">
          ✦{' '}
        </span>
        Tus cupones
        <span aria-hidden="true" className="text-rojo-vivo">
          {' '}✦
        </span>
      </p>
      {promo.coupons.map((c) => (
        <CouponTicket key={c.code} coupon={c} />
      ))}
    </div>
  );
}

// Each slide's soft shape and dot take the next pair of colors, like the original design.
const COLORS = [
  { blob: 'var(--color-cielo)', dot: 'var(--color-amarillo-vivo)' },
  { blob: 'var(--color-brote)', dot: 'var(--color-celeste)' },
  { blob: 'var(--color-durazno)', dot: 'var(--color-rojo-vivo)' },
  { blob: 'var(--color-rosa)', dot: 'var(--color-verde)' },
];

// Long enough to read the name, the description and the price before it moves on.
const AUTOPLAY_MS = 6000;

const buyNow = 'cart-btn flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-azul font-semibold text-white';
const detail = 'ghost-btn flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] border-azul font-semibold text-azul';

interface DotsProps {
  count: number;
  slide: number;
  onPick: (i: number) => void;
}

/** One bar per toy; the active one grows and fills up while its slide is on screen. */
function ProgressDots({ count, slide, onPick }: DotsProps) {
  return (
    <div className="flex items-center">
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Ver juguete ${i + 1}`}
          aria-pressed={i === slide}
          onClick={() => onPick(i)}
          className="flex h-11 items-center border-0 bg-transparent px-1"
        >
          {/* The active bar grows open (a transform, never a width change) and then fills up. */}
          <span
            className={`relative block h-1.5 origin-left overflow-hidden rounded-full bg-barra-fondo ${i === slide ? 'dot-grow w-11' : 'w-2'}`}
          >
            <span
              className="absolute inset-0 origin-left scale-x-0 rounded-full bg-azul"
              style={{ animation: i === slide ? `progress-bar ${AUTOPLAY_MS}ms linear forwards` : 'none' }}
            />
          </span>
        </button>
      ))}
    </div>
  );
}

interface ControlsProps extends DotsProps {
  onPrev: () => void;
  onNext: () => void;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** A round prev/next button. */
function ArrowButton({ side, onClick }: { side: 'prev' | 'next'; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={side === 'prev' ? 'Juguete anterior' : 'Juguete siguiente'}
      onClick={onClick}
      className="nav-btn flex size-11 shrink-0 items-center justify-center rounded-full border border-control-borde bg-white text-tinta"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={side === 'prev' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
      </svg>
    </button>
  );
}

/** Desktop: prev/next arrows, the "01 / 03" counter, and the progress bars. */
function Controls({ count, slide, onPrev, onNext, onPick }: ControlsProps) {
  return (
    <div className="flex items-center gap-4">
      <ArrowButton side="prev" onClick={onPrev} />
      <ArrowButton side="next" onClick={onNext} />
      <span className="font-display ml-1.5 min-w-[52px] text-[15px] font-semibold text-tinta-soft">
        {pad(slide + 1)} / {pad(count)}
      </span>
      <ProgressDots count={count} slide={slide} onPick={onPick} />
    </div>
  );
}

/**
 * Hero carousel: the toys of the catalog take turns over a soft shape that
 * morphs and picks up each one's color, with its name, price and "Comprar
 * ahora" beside it. In season a promo slide (the coupons) can open it. Autoplays
 * from the moment the page opens (it does not wait for the mouse to move away:
 * the cursor usually rests on it), and also advances with the arrows, a progress
 * bar or a swipe. With a single slide it simply stays.
 */
export function HomeHero({ slides }: { slides: HeroItem[] }) {
  const [slide, setSlide] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const touchX = useRef<number | null>(null);
  const count = slides.length;
  const rotates = count > 1;

  function restart() {
    if (timer.current) clearInterval(timer.current);
    if (!rotates) return;
    timer.current = setInterval(() => {
      setDir(1);
      setSlide((s) => (s + 1) % count);
    }, AUTOPLAY_MS);
  }

  // A manual move (arrow or dot) also resets the clock, so autoplay never
  // fires right on top of something the visitor just did.
  function go(d: 1 | -1) {
    setDir(d);
    setSlide((s) => (s + d + count) % count);
    restart();
  }

  function pick(i: number) {
    setDir(i < slide ? -1 : 1);
    setSlide(i);
    restart();
  }

  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    restart();
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
    // Starts once: `restart` only reads `count`, which is fixed for the life of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cur = slides[slide];
  const color = COLORS[slide % COLORS.length];

  return (
    <section
      id="top"
      // On a laptop or bigger the hero is the first screen, all of it, under the header and its garland.
      className="relative overflow-hidden pb-10 md:h-[calc(100svh-88px)] md:max-h-[920px] md:min-h-[620px] md:pb-0"
    >
      {/* The bottom edge of the hero is the little train's track. */}
      <TrainTrack size="sm" className="absolute inset-x-0 bottom-0 z-10" />
      {/* Mobile: a simple stacked carousel — same state, no blob or Ken Burns.
          The buttons are the call to action, so they land on the first screen. */}
      <div className="flex flex-col items-center gap-3 px-4 pb-8 pt-4 text-center md:hidden">
        {/* A horizontal swipe on the picture changes slide, as do the arrows below. */}
        <div
          className="relative h-[clamp(140px,28svh,300px)] w-full max-w-md touch-pan-y overflow-hidden rounded-2xl bg-white"
          onTouchStart={(e) => {
            touchX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchX.current === null || !rotates) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          }}
        >
          {cur.kind === 'promo' ? (
            <PromoVisual promo={cur} />
          ) : (
            <Image src={cur.img} alt={cur.product.name} fill sizes="28rem" className="object-contain" priority />
          )}
        </div>
        {cur.badge && <SlideBadge text={cur.badge} />}
        <h1 className="max-w-full text-balance font-display text-[28px] font-extrabold leading-[1.12] [overflow-wrap:break-word]">
          {nameOf(cur)}
        </h1>
        <p className="line-clamp-2 max-w-sm text-[15px] text-tinta-calida">{cur.desc}</p>
        {cur.kind === 'promo' ? (
          <Link href={cur.cta.href} className={`${buyNow} h-12 w-full max-w-md px-4 text-[15px] hover:text-white`}>
            {cur.cta.label} <span aria-hidden="true">&nbsp;›</span>
          </Link>
        ) : (
          <>
            <span className="text-sm text-tinta-soft">
              Precio <span className="font-display ml-1.5 text-lg font-extrabold text-tinta">{formatPrice(cur.product.priceCents)}</span>
            </span>
            <div className="flex w-full max-w-md flex-wrap items-center justify-center gap-2">
              <BuyNowButton product={cur.product} className={`${buyNow} h-12 min-w-[190px] flex-[1.4] px-4 text-[15px]`} />
              <Link href={`/producto/${cur.product.slug}`} className={`${detail} h-12 min-w-[120px] flex-1 px-4 text-[15px]`}>
                Ver detalle <span aria-hidden="true">&nbsp;›</span>
              </Link>
            </div>
          </>
        )}
        {/* The arrows flank the progress bars; a swipe on the picture still works too. */}
        {rotates && (
          <div className="flex items-center gap-2">
            <ArrowButton side="prev" onClick={() => go(-1)} />
            <ProgressDots count={count} slide={slide} onPick={pick} />
            <ArrowButton side="next" onClick={() => go(1)} />
          </div>
        )}
      </div>

      {/* Desktop: copy and controls on the left, the toy (or the promo) on its color shape on the right. */}
      <div className="mx-auto hidden h-full max-w-[75rem] grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-center gap-16 px-4 pb-6 md:grid lg:px-8">
        <div className="min-w-0">
          <div className="relative h-[400px]">
            {slides.map((s, i) => {
              const on = i === slide;
              const prev = i === (slide - dir + count) % count;
              return (
                <div
                  key={keyOf(s)}
                  aria-hidden={!on}
                  className="absolute inset-0 flex flex-col justify-center gap-5 transition-[opacity,transform,visibility] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
                  style={{
                    opacity: on ? 1 : 0,
                    visibility: on ? 'visible' : 'hidden',
                    transform: on ? 'translateY(0)' : prev ? 'translateY(-28px)' : 'translateY(28px)',
                  }}
                >
                  {s.badge && <SlideBadge text={s.badge} />}
                  <h1 className="line-clamp-3 text-balance font-display text-[44px] font-extrabold leading-[1.04] tracking-[-0.02em] [overflow-wrap:break-word] xl:text-[56px]">
                    {nameOf(s)}
                  </h1>
                  <p className="line-clamp-3 max-w-[44ch] text-lg leading-[1.55] text-tinta-calida">{s.desc}</p>
                  {s.kind === 'promo' ? (
                    <div className="flex items-center gap-3.5">
                      <Link href={s.cta.href} className={`${buyNow} h-[52px] px-[26px] hover:text-white`}>
                        {s.cta.label} <span aria-hidden="true">›</span>
                      </Link>
                    </div>
                  ) : (
                    <>
                      <span className="text-[15px] text-tinta-soft">
                        Precio{' '}
                        <span className="font-display ml-1.5 text-[28px] font-extrabold text-tinta">
                          {formatPrice(s.product.priceCents)}
                        </span>
                      </span>
                      <div className="flex items-center gap-3.5">
                        <BuyNowButton product={s.product} className={`${buyNow} h-[52px] px-[26px]`} />
                        <Link href={`/producto/${s.product.slug}`} className={`${detail} h-[52px] px-[22px]`}>
                          Ver detalle <span aria-hidden="true">›</span>
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          {rotates && (
            <div className="mt-6">
              <Controls count={count} slide={slide} onPrev={() => go(-1)} onNext={() => go(1)} onPick={pick} />
            </div>
          )}
        </div>

        <div className="relative h-[clamp(480px,78%,680px)]">
          <div
            className="blob absolute inset-0 transition-colors duration-[900ms] ease-out"
            style={{ backgroundColor: color.blob }}
          />
          <div
            className="blob-small absolute -bottom-2 right-2 size-[150px] opacity-55 transition-colors duration-[900ms] ease-out"
            style={{ backgroundColor: color.dot }}
          />
          {slides.map((s, i) => {
            const on = i === slide;
            const prev = i === (slide - dir + count) % count;
            const side = prev ? -dir : dir;
            return (
              <div
                key={keyOf(s)}
                aria-hidden={!on}
                className="absolute inset-[11%] overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_60px_-30px_rgb(26_23_20/0.45)] transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)]"
                style={{
                  opacity: on ? 1 : 0,
                  transform: on ? 'translateX(0) rotate(0deg) scale(1)' : `translateX(${side * 140}px) rotate(${side * 4}deg) scale(.9)`,
                }}
              >
                {s.kind === 'promo' ? (
                  <PromoVisual promo={s} large />
                ) : (
                  <Image
                    src={s.img}
                    alt={s.product.name}
                    fill
                    sizes="(min-width: 1200px) 520px, 45vw"
                    className="object-contain p-6"
                    style={{ animation: on ? 'ken-burns 3.6s cubic-bezier(.28,.11,.32,1) both' : 'none', transform: 'scale(1.04)' }}
                    priority={i === 0}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
