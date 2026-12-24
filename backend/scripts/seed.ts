/**
 * Remplit la base avec le contenu actuel du site (séries, épisodes, produits, annonces).
 *
 *   npm run db:seed
 *
 * Sans risque si on le relance : les séries et produits déjà présents (même identifiant)
 * ne sont pas modifiés, et les annonces ne sont ajoutées que si la table est vide.
 * Les images restent celles du site (/imagesDB/..., /assets/...) jusqu'à leur remplacement dans l'admin.
 */
import 'dotenv/config';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { prisma } from '../src/config/prisma';

type SeedData = {
  series: Array<Record<string, unknown> & { slug: string }>;
  episodes: Array<{ seriesSlug: string; number: number; title: string; pages: { url: string; publicId: null }[]; status: 'PUBLIE' | 'BROUILLON'; access: 'LIBRE' | 'MEMBRES' }>;
  products: Array<Record<string, unknown> & { slug: string }>;
  posts: Array<Record<string, unknown>>;
  collections?: Array<{ slug: string; title: string; description: string; buttonText: string; theme: string; imageUrl: string; productSlugs: string[] }>;
};

async function main() {
  const data = JSON.parse(readFileSync(join(__dirname, '..', 'prisma', 'seed-data.json'), 'utf8')) as SeedData;
  let created = { series: 0, episodes: 0, products: 0, posts: 0, collections: 0 };

  for (const s of data.series) {
    if (await prisma.series.findUnique({ where: { slug: s.slug } })) continue;
    await prisma.series.create({ data: s as never });
    created.series++;
  }

  for (const e of data.episodes) {
    const series = await prisma.series.findUnique({ where: { slug: e.seriesSlug }, select: { id: true } });
    if (!series) continue;
    if (await prisma.episode.findUnique({ where: { seriesId_number: { seriesId: series.id, number: e.number } } })) continue;
    await prisma.episode.create({
      data: { seriesId: series.id, number: e.number, title: e.title, pages: e.pages, status: e.status, access: e.access, publishedAt: e.status === 'PUBLIE' ? new Date() : null },
    });
    created.episodes++;
  }

  for (const p of data.products) {
    if (await prisma.product.findUnique({ where: { slug: p.slug } })) continue;
    await prisma.product.create({ data: p as never });
    created.products++;
  }

  if ((await prisma.post.count()) === 0) {
    for (const p of data.posts) {
      await prisma.post.create({ data: p as never });
      created.posts++;
    }
  }

  // Univers de la boutique : ajoutés seulement si aucun n'existe encore
  if ((await prisma.shopCollection.count()) === 0) {
    for (const [position, { productSlugs, ...c }] of (data.collections ?? []).entries()) {
      const products = await prisma.product.findMany({ where: { slug: { in: productSlugs } }, select: { id: true } });
      await prisma.shopCollection.create({ data: { ...c, position, products: { connect: products } } });
      created.collections++;
    }
  }

  console.log(`\n✔ Contenu ajouté : ${created.series} séries, ${created.episodes} épisodes, ${created.products} produits, ${created.posts} annonces, ${created.collections} univers.\n`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
