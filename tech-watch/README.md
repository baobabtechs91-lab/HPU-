# Tech Watch

Agrégateur de veille tech : récupère des flux RSS et des API publiques (Hacker News via Algolia,
GitHub Trending via l'API Search), permet de filtrer les articles par mots-clés / recherche plein
texte / source, et de sauvegarder ses favoris derrière un compte utilisateur.

## Stack

| Couche | Techno |
|---|---|
| Front | Next.js 14 (App Router, React 18, TypeScript) |
| Back | NestJS 10 (Node 22, TypeScript) |
| Base de données | PostgreSQL 16 |
| Queue / cache | Redis 7 + BullMQ (worker d'ingestion) |
| Ingestion | API Hacker News (Algolia), API GitHub Search, `rss-parser` |
| Auth | Argon2 + JWT (access 15 min) + refresh token en cookie httpOnly |

## Structure

```
tech-watch/
├── back/src/
│   ├── auth/       # register, login, refresh, JWT strategy, guard
│   ├── articles/   # listing public avec filtres q / keywords / source / pagination
│   ├── favorites/  # favoris par utilisateur (protégés JWT)
│   ├── sources/    # liste publique, ajout / suppression de flux RSS (JWT)
│   ├── ingest/     # worker BullMQ : fetch HN / GitHub / RSS + upsert articles
│   ├── database/   # pool pg + schéma auto (CREATE TABLE IF NOT EXISTS + seed sources)
│   └── common/     # rate limiting sur /auth
├── front/
│   ├── app/        # pages : / (feed), /login, /favorites, /sources
│   ├── components/ # Feed, ArticleCard, KeywordFilter, AuthForm, FavoritesView, SourcesView
│   └── lib/        # client API typé + stockage du token
├── docker-compose.yml  # db + redis + back (dev local)
└── .env.example
```

## Développement local

Prérequis : Node 22, Docker.

```bash
# 1. Base + cache + back (schéma créé automatiquement au boot)
cd tech-watch
docker compose up -d --build

# 2. Front
cd front
npm install
NEXT_PUBLIC_API_URL=http://localhost:3001 npm run dev
```

Ouvrir http://localhost:3000. L'ingestion démarre automatiquement au boot du back puis toutes les
30 minutes ; bouton « Lancer l'ingestion maintenant » dans la page Sources (connecté).

### Back seul (sans Docker pour le back)

```bash
cd tech-watch && docker compose up -d db redis
cd back && npm install
cp ../.env.example .env # adapter les valeurs, puis exporter les variables
npm run dev
```

## API

| Méthode | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | – | Inscription (email + mot de passe 8 car. min.) |
| POST | `/auth/login` | – | Connexion → access token + cookie refresh |
| POST | `/auth/refresh` | cookie | Renouvelle l'access token |
| POST | `/auth/logout` | – | Efface le cookie refresh |
| GET | `/auth/me` | JWT | Utilisateur courant |
| GET | `/articles?q=&keywords=&source=&page=&limit=` | – | Feed paginé avec filtres |
| GET | `/articles/:id` | – | Détail d'un article |
| GET | `/favorites` | JWT | Favoris de l'utilisateur |
| POST | `/favorites/:articleId` | JWT | Ajouter un favori |
| DELETE | `/favorites/:articleId` | JWT | Retirer un favori |
| GET | `/sources` | – | Sources + nombre d'articles |
| POST | `/sources` | JWT | Ajouter un flux RSS `{name, url}` |
| DELETE | `/sources/:id` | JWT | Supprimer une source |
| POST | `/ingest/run` | JWT | Déclencher l'ingestion |

## Déploiement (option B, cloud managed)

| Composant | Cible | Notes |
|---|---|---|
| Front | Vercel / Netlify | Variable `NEXT_PUBLIC_API_URL` = URL du back |
| Back | Render / Fly.io / Railway | Build `npm run build`, start `node dist/main.js`, port `PORT` |
| PostgreSQL | Neon / Supabase | Variable `DATABASE_URL` (le schéma est appliqué au boot) |
| Redis | Upstash / Render Redis | Variable `REDIS_URL` |
| CI | GitHub Actions | `npm ci && npm run build` dans `back/` et `front/` |

Variables d'environnement back en production : `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`,
`JWT_REFRESH_SECRET`, `FRONT_URL` (origin CORS exacte du front), `GITHUB_TOKEN` (optionnel),
`NODE_ENV=production`.

Le back étant un process long-lived (worker BullMQ + intervalle 30 min), privilégie un hébergement
with persistent process (Render web service, Fly.io) plutôt que serverless functions.

## Sécurité

- Mots de passe hashés **Argon2** (jamais en clair, jamais loggés).
- **JWT access token** courte durée (15 min) + **refresh token** en cookie `httpOnly`, `sameSite=lax`.
- `helmet` pour les headers HTTP, **CORS** restreint à `FRONT_URL`.
- **Rate limiting** en mémoire sur tous les endpoints `/auth` (30 req/min/IP).
- Validation des entrées via DTO `class-validator` (pipe global `whitelist`).
- Requêtes SQL **paramétrées** (`pg`), aucune concaténation d'input.
- Ingestion RSS : **anti-SSRF** (blocage des IPs privées / loopback / link-local après résolution DNS),
  timeout 15 s, max 50 items par flux.
- Secrets uniquement via variables d'environnement (jamais commités — `.env` ignoré).

## Limites connues du scaffold

- Refresh tokens non persistés en base : pas de rotation avec révocation par utilisateur.
- Rate limit en mémoire (à remplacer par Redis en multi-instances).
- Access token stocké en `localStorage` côté front (simple pour le scaffold ; en production,
  préfère un cookie httpOnly posé par le back).
- Couche data en SQL `pg` pur : Prisma ou TypeORM peuvent la remplacer sans changer les contrôleurs.
