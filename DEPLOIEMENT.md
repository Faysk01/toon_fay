# Mettre Talen en ligne — pas à pas

Durée : environ 45 minutes, une seule fois. Tout est gratuit. C'est la même méthode que pour Hostella.

| Partie | Hébergeur | Adresse obtenue (exemple) |
|---|---|---|
| Base de données | **Neon** | `postgresql://…neon.tech/…` |
| Backend (API) | **Render** | `https://talen-backend.onrender.com` |
| Site public + Talen Shop | **Vercel** (votre projet actuel) | `https://toon-fay.vercel.app` |
| Espace admin | **Vercel** (nouveau projet) | `https://toon-admin.vercel.app` |

Les clés à coller (`JWT_SECRET`, `REVALIDATE_SECRET`) sont dans **SECRETS-A-COPIER.txt**. Ce fichier n'est jamais envoyé sur GitHub.

---

## Étape 1 — Envoyer le projet sur GitHub

Le dépôt reste `toon_fay`, mais il contient maintenant 3 dossiers : `frontend`, `backend` et `admin`.

```powershell
cd C:\Users\Fayssal\Desktop\Talen\toon_dev
git add -A
git commit -m "Talen : backend, espace admin et site branché sur l'API"
git push origin main
```

## Étape 2 — Base de données sur Neon

1. Sur neon.com, cliquez **Create project**. Nom : `toon`. Région : **Frankfurt** (AWS eu-central-1).
2. Cliquez **Connect** et **décochez « Connection pooling »**, puis copiez l'adresse.
3. Gardez seulement `?sslmode=require` à la fin. Supprimez `&channel_binding=require` s'il est présent.

## Étape 3 — Backend sur Render

1. Sur render.com, cliquez **New → Blueprint**, puis choisissez le dépôt `toon_fay`. Render lit `render.yaml` et prépare `toon-backend`.
2. Remplissez les variables :

   | Variable | Valeur |
   |---|---|
   | `DATABASE_URL` | l'adresse Neon (étape 2) |
   | `JWT_SECRET` | voir SECRETS-A-COPIER.txt |
   | `REVALIDATE_SECRET` | voir SECRETS-A-COPIER.txt |
   | `CORS_ORIGIN` | `https://toon-fay.vercel.app,https://toon-admin.vercel.app` (à corriger après les étapes 4 et 5 si les adresses diffèrent) |
   | `SITE_URL` | `https://toon-fay.vercel.app` (l'adresse du site public) |
   | `CLOUDINARY_…` | vos 3 clés Cloudinary (le même compte que Hostella convient) |

3. Cliquez **Apply**. Au bout de 3 à 5 minutes, ouvrez `https://talen-backend.onrender.com/api/health` : vous devez voir `"status":"ok"`.
4. **Ajoutez le contenu actuel et votre compte admin** depuis votre PC. Le Shell de Render n'existe pas avec l'offre gratuite. Faites-le une fois que Render a terminé, car c'est lui qui crée les tables. Dans PowerShell :
   ```powershell
   cd C:\Users\Fayssal\Desktop\Talen\toon_dev\backend
   npm install
   $env:DATABASE_URL="VOTRE_ADRESSE_NEON"
   npm run db:seed
   npm run admin:create -- votre@email.com Fayssal NomDeFamille
   ```
   Notez le mot de passe provisoire, puis fermez ce terminal.

## Étape 4 — Site public sur Vercel (votre projet actuel)

Le site n'est plus à la racine du dépôt mais dans `frontend` :

1. Sur vercel.com, ouvrez votre projet Talen, puis **Settings → Build and Deployment → Root Directory** : choisissez **`frontend`**, puis **Save**.
2. **Settings → Environment Variables** :
   - `NEXT_PUBLIC_API_URL` = `https://talen-backend.onrender.com`
   - `REVALIDATE_SECRET` = voir SECRETS-A-COPIER.txt
3. **Settings → Git** : vérifiez que le dépôt `Faysk01/toon_fay` est bien connecté, avec la branche `main`.
4. Onglet **Deployments** → menu ⋯ du dernier déploiement → **Redeploy**.

## Étape 5 — Espace admin sur Vercel

1. Dans `admin/vercel.json`, remplacez `https://VOTRE-BACKEND.onrender.com` par l'adresse Render, puis :
   ```powershell
   git add -A ; git commit -m "Admin : adresse du backend" ; git push
   ```
2. Sur Vercel, cliquez **Add New → Project**, importez `toon_fay` **une deuxième fois**, et choisissez **`admin`** comme Root Directory. Nom conseillé : `toon-admin`.
3. Variable : `VITE_SITE_URL` = l'adresse du site (étape 4). Cliquez **Deploy**.
4. Ouvrez l'admin, connectez-vous avec le mot de passe provisoire, puis choisissez le vôtre.
5. Si les adresses Vercel diffèrent de celles prévues, corrigez `CORS_ORIGIN` et `SITE_URL` sur Render (onglet Environment) : Render redémarre.

## Étape 6 — Garder le backend réveillé (recommandé)

Le Render gratuit s'endort après 15 minutes sans visite, et le réveil prend environ 1 minute. Le site reste affiché grâce à son cache, mais une inscription ou une commande peut prendre plus de temps.

Sur GitHub, ouvrez le dépôt, puis **Settings → Secrets and variables → Actions → onglet Variables → New variable** :
`BACKEND_URL` = `https://talen-backend.onrender.com`

Le fichier `.github/workflows/reveil-backend.yml` appellera alors le backend toutes les 10 minutes.

## Étape 7 — Vérifier sur téléphone

- [ ] Dans l'admin, publiez un épisode de test, puis rechargez le site : il apparaît dans « Dernières mises à jour » (patientez jusqu'à 1 minute).
- [ ] Sur le site, créez un compte lecteur, puis ouvrez un épisode « Membres » : il s'affiche.
- [ ] Passez une commande de test dans Talen Shop, puis vérifiez qu'elle apparaît dans **Commandes** avec la position GPS.

## Ensuite

Chaque `git push` met à jour automatiquement le site, l'admin et le backend.
