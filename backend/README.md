# Talen — Backend (API)

Express + Prisma 7 + PostgreSQL, sur le modèle de Hostella.

```bash
npm install
npm run db:up        # PostgreSQL dans Docker (port 5437)
npm run db:deploy    # crée / met à jour les tables
npm run db:seed      # contenu actuel du site (séries, épisodes, produits, annonces)
npm run admin:create -- email@exemple.com Prénom Nom
npm run dev          # http://localhost:5000
```

- `GET  /api/public/catalog | series/:slug | series/:slug/episodes/:n | products | posts` : contenu du site public
- `POST /api/public/orders` : commandes de la boutique (prix recalculés côté serveur)
- `/api/users/...` : comptes des lecteurs (inscription, connexion, mes commandes). Session dans un cookie HttpOnly de 30 jours, avec l'en-tête anti-CSRF `x-toon-client`.
- `/api/admin/...` : espace admin. Session dans un cookie HttpOnly de 8 h, avec l'en-tête anti-CSRF `x-toon-admin`, un mot de passe provisoire à changer et un journal d'audit.

Commandes utiles :
- `npm run admin:reset -- email` : nouveau mot de passe provisoire
- `npm run db:migrate` : après une modification de `prisma/schema.prisma`
- `npm run db:studio` : voir la base dans le navigateur
