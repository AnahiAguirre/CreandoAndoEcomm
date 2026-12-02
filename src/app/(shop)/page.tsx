import { coverImage, type Product } from '@/domain/catalog/product';
import { toCartProduct } from '@/components/product-card';
import { fromPrice, fromPriceOfKind, heroProduct, heroToys, homeShowcase } from '@/domain/catalog/storefront';
import { CATEGORY_SLUGS } from '@/components/nav-links';
import { container } from '@/lib/container';
import { PRINTABLES_VISIBLE } from '@/lib/features';

import { BenefitsRow } from './_components/benefits-row';
import { CategoryShop } from './_components/category-shop';
import { ClosingAbout } from './_components/closing-about';
import { FamilyQuestions } from './_components/family-questions';
import { HomeHero } from './_components/home-hero';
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
  const toys = heroToys(products);
  // Without a toy in stock there is nothing to rotate: a still hero that sells the catalog instead.
  const hero = toys.length === 0 ? heroProduct(products) : undefined;

  return (
    <>
      {toys.length > 0 ? (
        <HomeHero
          slides={toys.map((p) => {
            const img = imageOf(p);
            return {
              product: toCartProduct(p, img),
              desc: firstSentence(p.description) || 'Elegido por profesionales de la salud para jugar sin pantallas.',
              img: img ?? '/home/logo.jpeg',
            };
          })}
        />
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
