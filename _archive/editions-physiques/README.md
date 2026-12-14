# Éditions physiques (archivé)

Partie de **Toon Shop** qui vendait les toons en version papier (tomes, collectors, coffrets) :
collection sur fond blanc, page « librairie » de chaque livre avec couverture 3D, extrait à feuilleter,
ajout au panier et achat direct.

Elle a été retirée du site pour le lancement, mais tout le code est conservé ici
(mêmes chemins que dans le projet). Ce dossier est ignoré par TypeScript et ESLint.

## Contenu

| Fichier archivé | Rôle |
| --- | --- |
| `app/shop/editions/page.tsx` | Page collection `/shop/editions` |
| `app/shop/editions/[id]/page.tsx` | Page d'un livre `/shop/editions/book_001` |
| `src/components/editions/BookDetail.tsx` | Présentation d'un livre (prix, extrait, caractéristiques…) |
| `src/components/editions/BookCard.tsx` | Carte d'un livre dans la collection |
| `src/components/editions/BookCover3D.tsx` | Couverture en « vrai livre » 3D |
| `src/components/shop/ShopBDBooks.tsx` | Section « Éditions Physiques » de la page `/shop` |
| `src/data/booksData.ts` | Les 8 livres (`BOOKS_DATA`) + recherche `searchBooks` |

La carte de livraison (`src/components/shop/DeliveryMap.tsx`) et la page de commande restent actives :
elles servent à tous les produits.

## Pour réactiver

1. Recopier les fichiers ci-dessus à leur place dans le projet (même chemin, sans `_archive/editions-physiques/`).
2. `src/data/productsData.ts` :
   - `import { BOOKS_DATA } from "@/data/booksData";`
   - ajouter `...BOOKS_DATA,` au début de `ALL_PRODUCTS` ;
   - dans `productHref`, renvoyer `` `/shop/editions/${p.id}` `` quand `p.type === "book"`.
   (Attention à l'import circulaire : `booksData.ts` importe `Product` depuis `productsData.ts`.
   Le plus simple est de déplacer `BOOKS_DATA` directement dans `productsData.ts`.)
3. `app/shop/page.tsx` : réimporter `ShopBDBooks` et l'afficher juste après `<ShopHeroCarousel />`.
4. `src/components/shop/ShopShell.tsx` : remettre `"/shop/editions"` dans `LIGHT_SHOP_PATHS`.
5. `src/components/ThemeController.tsx` : remettre `pathname.startsWith("/shop/editions")` dans `isLightShop`.
6. (Optionnel) `ShopHeroCarousel.tsx` : le bouton du slide « Culture & Lecture » peut renvoyer vers `/shop/editions`.
