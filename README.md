# Talen — Site, boutique, API et espace admin

```
toon_dev/
├── frontend/   Site public Talen + Talen Shop (Next.js)   → Vercel   http://localhost:3000
├── backend/    API + base de données (Express)          → Render   http://localhost:5000
└── admin/      Espace d'administration (React)          → Vercel   http://localhost:5173
```

Même organisation que Hostella.

- **Le site public** affiche les séries, les épisodes, les produits et les annonces publiés depuis l'admin. Les lecteurs peuvent créer un compte, lire les épisodes « Membres » et commander dans la boutique.
  Si l'API ne répond pas, le site garde sa dernière version en cache. Sans API configurée, il utilise ses données locales (`frontend/src/data`).
- **L'admin** sert à :
  - publier les toons (séries, épisodes, pages en images) ;
  - gérer la boutique (produits, annonces « À la une » / « À savoir », commandes) ;
  - suivre les lecteurs inscrits ;
  - gérer les administrateurs et consulter le journal d'audit.

---

## 1. Premier lancement sur votre ordinateur

Prérequis : **Node.js 20+** et **Docker Desktop** (comme pour Hostella).

### a) Backend + base de données

```bash
cd backend
copy .env.example .env      # (Windows) — puis ouvrez .env et changez JWT_SECRET
npm install
npm run db:up               # démarre PostgreSQL dans Docker (port 5437)
npm run db:deploy           # crée les tables
npm run db:seed             # ajoute les séries, épisodes, produits et annonces actuels du site
npm run admin:create -- votre@email.com Prénom Nom
npm run dev                 # API sur http://localhost:5000
```

`admin:create` affiche un **mot de passe provisoire** une seule fois : notez-le. Le premier compte créé est super administrateur.

### b) Espace admin (2ᵉ terminal)

```bash
cd admin
copy .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Connectez-vous avec votre e-mail et le mot de passe provisoire, puis choisissez votre mot de passe personnel.

### c) Site public (3ᵉ terminal)

```bash
cd frontend
copy .env.example .env.local
npm install
npm run dev                 # http://localhost:3000
```

---

## 2. Images avec Cloudinary

Dans `backend/.env`, renseignez les trois clés de votre compte Cloudinary (Dashboard → API Keys) :

```
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

Redémarrez ensuite le backend. Dans l'admin, les couvertures, les **pages des épisodes** (plusieurs à la fois), les produits et les annonces partent alors directement du navigateur vers Cloudinary. Le backend signe chaque envoi. Les images sont rangées dans `toon/series`, `toon/episodes`, `toon/produits` et `toon/annonces`.

Sans Cloudinary, vous pouvez coller l'adresse d'une image (Cloudinary, Pexels, Unsplash) ou d'une image déjà présente dans le site (`/imagesDB/...`).

---

## 3. Mise en ligne

Suivez **DEPLOIEMENT.md** : base de données sur Neon, backend sur Render, site et admin sur Vercel, le tout depuis le dépôt GitHub `toon_fay`.

---

## 4. Au quotidien

| Je veux… | Où dans l'admin |
|---|---|
| Publier une nouvelle série | **Séries et épisodes** → Nouvelle série → ajouter les épisodes → **Publier la série** |
| Publier un épisode | Série → **Nouvel épisode** → **Ajouter des pages** (sélectionnez toutes les images, rangées par nom 1, 2, 3…) → **Publier l'épisode** |
| Réserver un épisode aux inscrits | Épisode → « Lecteurs inscrits uniquement » |
| Mettre une série en avant sur l'accueil | Série → Modifier → « Top Séries » / « Fraîchement sortis » |
| Ajouter / modifier un produit, son prix, son stock | **Produits** |
| Choisir les produits de « Tendances » et « Sélection » | **Produits** → Modifier → cases Sections |
| Publier un événement ou une information | **Annonces** (« À la une » / « À savoir ») |
| Traiter une commande, voir l'adresse GPS, appeler le client sur WhatsApp | **Commandes** |
| Suspendre un compte lecteur | **Lecteurs** |
| Donner l'accès à un collègue | **Administrateurs** (super admin) |

Le site public se met à jour en moins d'une minute après chaque modification, si `SITE_URL` et `REVALIDATE_SECRET` sont configurés. Sinon, il se met à jour au plus tard en 5 minutes.

> **Paiements :** Mobile Money est encore une **simulation** (aucun débit réel) : la commande est enregistrée comme « payée ». Le paiement à la livraison et le virement créent une commande « à payer » / « en attente ». Le branchement d'un vrai service de paiement (CinetPay, PayDunya, FedaPay…) se fera dans `backend/src/modules/public/public.route.ts`.
