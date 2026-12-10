import { coverImage, type Product } from '@/domain/catalog/product';
import { toCartProduct } from '@/components/product-card';
import { fromPrice, fromPriceOfKind, heroProduct, heroToys, homeShowcase } from '@/domain/catalog/storefront';
import { CATALOG_LINKS, CATEGORY_SLUGS } from '@/components/nav-links';
import { type PromoCoupon, promoCoupons } from '@/domain/coupons/promo';
import { container } from '@/lib/container';
import { PRINTABLES_VISIBLE } from '@/lib/features';
import { isChristmasSeason } from '@/lib/season';

import { BenefitsRow } from './_components/benefits-row';
import { CategoryShop } from './_components/category-shop';
import { ClosingAbout } from './_components/closing-about';
import { FamilyQuestions } from './_components/family-questions';
import { type HeroItem, HomeHero } from './_components/home-hero';
import { PrintablesFan } from './_components/printables-fan';
import { ProductShowcase } from './_components/product-showcase';
import { ShopHero } from './_components/shop-hero';

export const dynamic = 'force-dynamic';

/** The home's own drawings, for a product that has no photo in the catalog yet. */
const HOME_ART: Record<string, string> = {
  'pista-de-trenes-de-madera': '/home/pista-trenes.png',
  'autopista-didactica': '/home/autopista.png',
  'rompecabezas-de-animales': '/home/rompecabezas-animales.png',
};

/**
 * In the Christmas season, the carousel opens with the coupons (written from their real
 * settings, see promoCoupons). None active, out of season, or the lookup fails: no promo slide.
 */
const HERO_PROMO_CODES = ['NAVIDAD10'];

async function christmasPromoSlide(): Promise<HeroItem | null> {
  if (!isChristmasSeason()) return null;
  let coupons: PromoCoupon[] = [];
  try {
    // The carousel's picture shows only NAVIDAD10; the band over the header still lists every promo coupon.
    coupons = promoCoupons(await container.coupons.list()).filter((c) => HERO_PROMO_CODES.includes(c.code));
  } catch (err) {
    console.error('[promo] no se pudieron leer los cupones', err);
  }
  if (coupons.length === 0) return null;
  return {
    kind: 'promo',
    badge: 'Especial Navidad',
    title: 'Regalos con descuento',
    desc: `Usá ${coupons.map((c) => c.code).join(' o ')} al pagar y llevate tu regalo con descuento.`,
    coupons,
    cta: { label: 'Ver Especial Navidad', href: CATALOG_LINKS.especialNavidad },
  };
}

/** The hero shows one whole sentence of the description, never one cut off mid-word. */
function firstSentence(text: string | null | undefined): string {
  const t = (text ?? '').trim();
  const end = t.search(/[.!?](\s|$)/);
  return end === -1 ? t : t.slice(0, end + 1);
}

function imageOf(product: Product): string | null {
  const cover = coverImage(product);
  return cover ? container.assetUrls.publicImageUrl(cover.storagePath) : (HOME_ART[product.slug] ?? null);
}

/**
 * The home sells: every section ends in a way to buy. Products, prices and photos
 * come from the catalog, so whatever the admin loads (and marks as featured) shows up here.
 */
export default async function HomePage() {
  const [products, categories] = await Promise.all([
    container.catalog.list.execute(),
    container.catalog.storefrontCategories.execute(),
  ]);
  const categoryName = (p: Product) => categories.find((c) => c.id === p.categoryId)?.name;
  const booksCategory = categories.find((c) => c.slug === CATEGORY_SLUGS.libros);
  const prices = {
    juguetes: fromPriceOfKind(products, 'physical'),
    // A null price hides the printables card (see CategoryShop).
    imprimibles: PRINTABLES_VISIBLE ? fromPriceOfKind(products, 'digital') : null,
    libros: fromPrice(products, booksCategory?.id),
  };
  // The books card shows a real book: the Dino one if it's there, else any book with a photo.
  const books = products.filter((p) => booksCategory && p.categoryId === booksCategory.id);
  const coverBook = books.find((p) => p.slug.includes('dino') && coverImage(p)) ?? books.find((p) => coverImage(p));
  const booksImageUrl = coverBook ? imageOf(coverBook) : null;
  // In the Christmas season the "Especial Navidad" toys open the carousel; the usual ones follow.
  const christmasCategory = isChristmasSeason()
    ? categories.find((c) => c.slug === CATEGORY_SLUGS.especialNavidad)
    : undefined;
  const toys = heroToys(products, 6, christmasCategory?.id);
  // Without a toy in stock there is nothing to rotate: a still hero that sells the catalog instead.
  const hero = toys.length === 0 ? heroProduct(products) : undefined;
  const promo = await christmasPromoSlide();
  const slides: HeroItem[] = [
    ...(promo ? [promo] : []),
    ...toys.map((p): HeroItem => {
      const img = imageOf(p);
      return {
        kind: 'product',
        product: toCartProduct(p, img),
        desc: firstSentence(p.description) || 'Elegido por profesionales de la salud para jugar sin pantallas.',
        img: img ?? '/home/logo.jpeg',
        badge: christmasCategory && p.categoryId === christmasCategory.id ? 'Especial Navidad' : undefined,
      };
    }),
  ];

  return (
    <>
      {toys.length > 0 ? (
        <HomeHero slides={slides} />
      ) : (
        <ShopHero product={hero} imageUrl={hero ? imageOf(hero) : null} />
      )}
      {/* What a buyer wants to know before paying, right under the first screen. */}
      <BenefitsRow />
      <CategoryShop prices={prices} booksImageUrl={booksImageUrl} />
      <ProductShowcase products={homeShowcase(products).map((p) => ({ product: p, imageUrl: imageOf(p), categoryName: categoryName(p) }))} />
      {PRINTABLES_VISIBLE && <PrintablesFan fromPriceCents={prices.imprimibles} />}
      <ClosingAbout />
      {/* The doubts before paying (once a three-step band) close the page as questions. */}
      <FamilyQuestions />
    </>
  );
}
