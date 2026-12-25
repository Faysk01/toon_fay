-- Talen Shop : nouvelles catégories pour un public jeune (anciens noms convertis)
UPDATE "products" SET "category" = 'Électronique'      WHERE "category" IN ('Ordinateurs', 'Smartphones');
UPDATE "products" SET "category" = 'Son & Musique'     WHERE "category" = 'Audio';
UPDATE "products" SET "category" = 'Jeux & Fun'        WHERE "category" = 'Gaming';
UPDATE "products" SET "category" = 'Accessoires'       WHERE "category" = 'Wearables';
UPDATE "products" SET "category" = 'Mode & Streetwear' WHERE "category" = 'Mode';
UPDATE "products" SET "category" = 'Déco & Chambre'    WHERE "category" = 'Maison';
