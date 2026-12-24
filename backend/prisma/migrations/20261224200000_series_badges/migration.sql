-- Badges de couverture choisis dans une liste fixe (comme sur les sites de webtoons)
-- Les anciennes étiquettes libres sont converties ; celles qui ne correspondent à rien sont retirées.
UPDATE "series" SET "tag" = CASE UPPER(TRIM("tag"))
  WHEN 'NEW' THEN 'NOUVEAU'
  WHEN 'NOUVEAU' THEN 'NOUVEAU'
  WHEN 'TOP 1' THEN 'POPULAIRE'
  WHEN 'TOP' THEN 'POPULAIRE'
  WHEN 'HOT' THEN 'POPULAIRE'
  WHEN 'BEST' THEN 'POPULAIRE'
  WHEN 'POPULAIRE' THEN 'POPULAIRE'
  WHEN 'CŒUR' THEN 'COUP_DE_COEUR'
  WHEN 'COEUR' THEN 'COUP_DE_COEUR'
  WHEN 'ORIGINAL' THEN 'EXCLUSIF'
  WHEN 'EXCLUSIF' THEN 'EXCLUSIF'
  WHEN 'TERMINÉ' THEN 'TERMINE'
  WHEN 'TERMINE' THEN 'TERMINE'
  ELSE NULL
END
WHERE "tag" IS NOT NULL;

-- La couleur dépend maintenant du badge
ALTER TABLE "series" DROP COLUMN "tagColor";
