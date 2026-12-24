-- Univers de la boutique (cartes sous le carrousel) et leurs produits
-- CreateTable
CREATE TABLE "shop_collections" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "buttonText" TEXT NOT NULL DEFAULT 'Découvrir',
    "theme" TEXT NOT NULL DEFAULT 'SOMBRE',
    "imageUrl" TEXT NOT NULL,
    "imagePublicId" TEXT,
    "productBgUrl" TEXT,
    "productBgPublicId" TEXT,
    "status" "PublishStatus" NOT NULL DEFAULT 'PUBLIE',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shop_collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_ProductToShopCollection" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ProductToShopCollection_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "shop_collections_slug_key" ON "shop_collections"("slug");

-- CreateIndex
CREATE INDEX "shop_collections_status_position_idx" ON "shop_collections"("status", "position");

-- CreateIndex
CREATE INDEX "_ProductToShopCollection_B_index" ON "_ProductToShopCollection"("B");

-- AddForeignKey
ALTER TABLE "_ProductToShopCollection" ADD CONSTRAINT "_ProductToShopCollection_A_fkey" FOREIGN KEY ("A") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductToShopCollection" ADD CONSTRAINT "_ProductToShopCollection_B_fkey" FOREIGN KEY ("B") REFERENCES "shop_collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Les 4 univers d'origine (une seule fois, à la création de la table), avec les produits d'exemple de « Cadeaux »
INSERT INTO "shop_collections" ("id", "slug", "title", "description", "buttonText", "theme", "imageUrl", "position", "updatedAt") VALUES
  (gen_random_uuid()::text, 'beaute-soins', 'Beauté & Soins', 'Voir nos produits de qualité, pour une très belle peau.', 'Découvrir', 'SOMBRE', '/assets/shopService/beauty.png', 0, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'decoration', 'Décoration', 'Consultez notre service de décoration d''événement.', 'Découvrir', 'ORANGE', '/assets/shopService/decoration.png', 1, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'cadeaux', 'Cadeaux', 'Voir les produits sélectionnés spécialement pour vous.', 'Voir plus', 'VERT', '/assets/shopService/cadeau.png', 2, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'personnalisation', 'Personnalisation', 'Personnalisez vos objets avec nos services dédiés.', 'Découvrir', 'CLAIR', '/assets/shopService/personnalisation.png', 3, CURRENT_TIMESTAMP);

INSERT INTO "_ProductToShopCollection" ("A", "B")
SELECT p."id", c."id"
FROM "products" p, "shop_collections" c
WHERE c."slug" = 'cadeaux' AND p."slug" IN ('apple-airpods-pro-2', 'sony-wf-1000xm5', 'jbl-charge-5', 'garmin-venu-3');
