-- Le site reprend le nom « Toon » (au lieu de « Talen »).
-- Seul le mot entier « Talen » est remplacé (« talents » n'est pas touché).
-- Les anciens messages du chat de support restent tels quels (historique).

-- Chat de support : valeurs par défaut et réglages
ALTER TABLE "support_config" ALTER COLUMN "botName" SET DEFAULT 'Assistant Toon';
ALTER TABLE "support_config" ALTER COLUMN "whatsappMessage" SET DEFAULT 'Bonjour Toon, j''ai besoin d''aide.';
UPDATE "support_config" SET
  "botName" = regexp_replace("botName", '\mTalen\M', 'Toon', 'g'),
  "welcomeMessage" = regexp_replace("welcomeMessage", '\mTalen\M', 'Toon', 'g'),
  "whatsappMessage" = regexp_replace("whatsappMessage", '\mTalen\M', 'Toon', 'g');
UPDATE "support_questions" SET
  "question" = regexp_replace("question", '\mTalen\M', 'Toon', 'g'),
  "answer" = regexp_replace("answer", '\mTalen\M', 'Toon', 'g')
WHERE "question" ~ '\mTalen\M' OR "answer" ~ '\mTalen\M';

-- Boutique : catégorie « Goodies Talen » → « Goodies Toon », textes des produits et univers
UPDATE "products" SET "category" = 'Goodies Toon' WHERE "category" = 'Goodies Talen';
UPDATE "products" SET
  "name" = regexp_replace("name", '\mTalen\M', 'Toon', 'g'),
  "description" = regexp_replace("description", '\mTalen\M', 'Toon', 'g')
WHERE "name" ~ '\mTalen\M' OR "description" ~ '\mTalen\M';

-- Actualités (« À la une », « À savoir »)
UPDATE "posts" SET
  "title" = regexp_replace("title", '\mTalen\M', 'Toon', 'g'),
  "description" = regexp_replace("description", '\mTalen\M', 'Toon', 'g'),
  "body" = regexp_replace("body", '\mTalen\M', 'Toon', 'g')
WHERE "title" ~ '\mTalen\M' OR "description" ~ '\mTalen\M' OR "body" ~ '\mTalen\M';

-- Univers de la boutique
UPDATE "shop_collections" SET
  "title" = regexp_replace("title", '\mTalen\M', 'Toon', 'g'),
  "description" = regexp_replace("description", '\mTalen\M', 'Toon', 'g')
WHERE "title" ~ '\mTalen\M' OR "description" ~ '\mTalen\M';
