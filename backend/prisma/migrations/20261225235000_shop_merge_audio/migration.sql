-- Talen Shop : « Son & Musique » rejoint « Électronique » ; « Sport & Bien-être » est retirée
UPDATE "products" SET "category" = 'Électronique' WHERE "category" IN ('Son & Musique', 'Audio');
UPDATE "products" SET "category" = 'Accessoires'  WHERE "category" = 'Sport & Bien-être';
