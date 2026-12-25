-- Talen Shop : vente directe par WhatsApp (snacks, boissons, fait maison)
-- AlterTable
ALTER TABLE "products" ADD COLUMN     "sellerName" TEXT,
ADD COLUMN     "sellerWhatsapp" TEXT,
ADD COLUMN     "unit" TEXT;


-- Produits de départ « Snacks & Boissons », NON publiés : dans l'admin, renseignez le nom et le
-- numéro WhatsApp de la vendeuse, ajustez le prix, puis cochez « Publié ».
INSERT INTO "products" ("id", "slug", "name", "description", "price", "category", "tag", "imageUrl", "highlights", "unit", "isPublished", "position", "updatedAt") VALUES
  (gen_random_uuid()::text, 'croissants-au-beurre', 'Croissants au beurre', 'Croissants dorés et feuilletés, faits le matin même. Parfaits au petit-déjeuner ou au goûter.', 1000, 'Snacks & Boissons', 'Fait maison', '/assets/snacks/croissants.png', ARRAY['Faits le matin même', 'Pur beurre', 'Livrés tièdes si possible'], 'le lot de 4', false, -60, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'pains-au-chocolat', 'Pains au chocolat', 'Pâte feuilletée et deux barres de chocolat fondant : le classique qui fait plaisir à tout le monde.', 1200, 'Snacks & Boissons', 'Fait maison', '/assets/snacks/pains-au-chocolat.png', ARRAY['Deux barres de chocolat', 'Pâte feuilletée maison'], 'le lot de 4', false, -59, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'crepes-au-sucre', 'Crêpes au sucre', 'Crêpes fines et moelleuses, roulées au sucre. Simple, rapide, délicieux.', 750, 'Snacks & Boissons', 'Fait maison', '/assets/snacks/crepes-sucre.png', ARRAY['Pâte maison', 'Fines et moelleuses'], 'le lot de 3', false, -58, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'crepes-au-chocolat', 'Crêpes au chocolat', 'Crêpes pliées et nappées de pâte à tartiner au chocolat. Le goûter préféré des gourmands.', 1000, 'Snacks & Boissons', 'Gourmand', '/assets/snacks/crepes-chocolat.png', ARRAY['Généreusement nappées', 'Pâte maison'], 'le lot de 3', false, -57, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'jus-de-bissap', 'Jus de bissap', 'Jus de fleurs d''hibiscus, menthe et une touche de vanille. Servi bien frais.', 500, 'Snacks & Boissons', 'Bien frais', '/assets/snacks/bissap.png', ARRAY['Fleurs d''hibiscus', 'Menthe et vanille', 'Bien frais'], 'la bouteille de 50 cl', false, -56, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'jus-de-gingembre', 'Jus de gingembre', 'Gingembre frais pressé, citron et un peu de sucre : ça pique juste ce qu''il faut.', 500, 'Snacks & Boissons', 'Bien frais', '/assets/snacks/gingembre.png', ARRAY['Gingembre frais', 'Citron pressé', 'Bien frais'], 'la bouteille de 50 cl', false, -55, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'degue', 'Dèguè', 'Dèguè bien frais : petits grains de mil et yaourt sucré, le dessert préféré de Ouaga.', 500, 'Snacks & Boissons', 'Local', '/assets/snacks/degue.png', ARRAY['Mil et yaourt', 'Bien frais'], 'le pot', false, -54, CURRENT_TIMESTAMP);
