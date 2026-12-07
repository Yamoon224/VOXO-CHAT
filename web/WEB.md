# WEB SYSTEM

## Rôle du document
- Référence d'implémentation du volet web : ce qui s'exécute dans un navigateur ou sur un site client.
  Équivalent de `mobile/MOBILE.md` pour les SDK natifs.
- En cas de doute, on suit cet ordre :
  - `mobile/CONTRACT.md` (le contrat API `/widget/*` fait autorité, toujours, pour web comme pour mobile)
  - `web/CONTRACT.md` (ce que le web ajoute ou change)
  - ce document, puis `web/WIDGET.md` pour le widget
  - les patterns déjà validés dans le repo

## Trois livrables
| Livrable | Emplacement | Stack | Rôle |
|---|---|---|---|
| Tableau de bord | `web/dashboard/` | Next.js (App Router, build `--webpack`), React, Tailwind, Radix UI, `next-intl` (FR/EN), `axios`, `zustand`, `sonner` | Console du propriétaire et de son équipe : conversations, base de connaissances, canaux, actions agentiques, sources de données, facturation. Console d'administration plateforme sous `/admin`. |
| Widget | `web/widget/` | JavaScript vanilla, Vite, bundle IIFE unique `widget.js`, zéro dépendance runtime, Shadow DOM | Chat embarqué sur les sites clients par une balise `<script>`. Détail et règles : `web/WIDGET.md`. |
| Plugin WordPress | `web/wordpress-plugin/voxo-chat/` | PHP, un seul fichier + traductions | Pose le `<script>` du widget avec le `tenant_id` saisi dans l'administration WordPress, et expose le connecteur de catalogue WooCommerce. |

Le widget est le pendant web des SDK mobiles : même contrat, mêmes limites, mêmes fonctions.

## Équivalences avec le volet mobile
| Capacité | Mobile (SDK) | Web (widget) |
|---|---|---|
| Identification du tenant | `tenantId` dans la config | `data-tenant-id` ou `window.ChatBotConfig.tenantId` |
| Contrôle d'accès | liste d'identifiants d'application (`X-App-Id`), déclaratif | liste de domaines (`Origin`), blocage optionnel |
| Rôle utilisateur (RBAC) | `identityTokenProvider` / `getIdentityToken` | `getIdentityToken` ou `identityToken` dans la config |
| Langue | `locale: fr \| en`, `setLocale` | `data-locale` ou `locale`, sélecteur de langue |
| Historique | conversations archivées (stockage local) | historique local du navigateur, 30 jours |
| Notifications | push (FCM/APNs), `POST /widget/push-token` | temps réel par WebSocket tant que la page est ouverte |
| Aperçu de saisie conseiller | `enableLiveTyping` | option `features.liveTypingPreview` |
| Interface | écran fourni, ou core seul pour une UI maison | interface fournie (Shadow DOM) |

## Règles de base
- **250 lignes maximum par fichier** pour tout nouveau code (voir les dettes reconnues dans `WIDGET.md`).
- Une responsabilité par fichier ; fonctions courtes ; pas de code mort ni de second client API.
- **Aucun secret côté navigateur.** Le `tenantId` est public ; le secret d'identité (RBAC) ne quitte jamais le
  backend du site client.
- Tout appel réseau du widget passe par `src/api.js` ; celui du tableau de bord par `src/lib/api.js`.
- Les règles partagées (fichiers, domaines, applications, markdown) vivent dans `shared/` à la racine :
  ne jamais les dupliquer à la main.
- Textes du tableau de bord : jamais en dur, toujours dans `web/dashboard/src/messages/{fr,en}.json`
  (parité vérifiée par `node scripts/audit-i18n.mjs`).

## Commandes
```bash
cd web/dashboard && npm run dev | lint | test:unit | build
cd web/widget    && npm run dev | test | build:copy     # copie dans backend/public
```

## Checklist avant livraison
- Contrat touché : `mobile/CONTRACT.md` et `web/CONTRACT.md` mis à jour, SDK mobiles alignés.
- Widget : budget de bundle respecté (`copy-to-backend.js` est bloquant), `npm test` vert.
- Dashboard : lint, tests unitaires, audit i18n et `npm run build` verts.
- Docker : le contexte de build est la racine du dépôt (voir `docs/DOKPLOY_DEPLOYMENT.md`).
