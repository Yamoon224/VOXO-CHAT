# Connecteurs de données et RBAC

Le chatbot peut lire des données **en direct** (lecture seule) dans PostgreSQL, MySQL/MariaDB, MongoDB, Airtable, Notion et Google Sheets, avec des droits qui dépendent du rôle de l'utilisateur.

Activez d'abord le mode agentique (`Agentic` dans le dashboard). Les connecteurs partagent ce réglage et la permission `agentic` (owner par défaut).

## 1. Sécurité : comment ça marche

- Le LLM n'écrit **jamais** de SQL ni de formule. Il demande `data_query(source, resource, select, filters, order_by, limit)` ; le serveur compile une requête paramétrée.
- Tables et colonnes viennent de l'**introspection** de la source (liste blanche). Rien d'autre n'est interrogeable.
- **Refus par défaut** : un connecteur fraîchement créé n'expose rien tant que la politique d'accès n'attribue pas de droits.
- Postgres : connexion en transaction `READ ONLY`, timeout 5 s, hôtes privés refusés (SSRF), 50 lignes max. Utilisez malgré tout un utilisateur DB en lecture seule limité aux tables utiles.
- Les identifiants sont chiffrés (AES-256-GCM, clé `AGENT_ACTION_ENCRYPTION_KEY`) et jamais renvoyés par l'API.

## 2. Identité et rôle de l'utilisateur

Le rôle **ne peut pas** être envoyé en clair par le navigateur (falsifiable). Le backend de votre site signe un jeton JWT (HS256) avec le secret d'identité du tenant.

1. `POST /api/tenant/data-connectors/identity/rotate` → renvoie `secret` **une seule fois**. Garder côté serveur uniquement.
2. À la connexion de l'utilisateur, votre backend signe :

```js
jwt.sign(
  { sub: 'user-123', role: 'customer', claims: { accountId: 'A-77' } },
  IDENTITY_SECRET,
  { algorithm: 'HS256', expiresIn: '1h' }   // 24 h maximum
);
```

3. Le widget le transmet à chaque message :

```js
// jeton fixe
VoxoChat.init({ tenantId: '...', identityToken: token });
// ou, recommandé, lu à chaque message (suit connexion / déconnexion)
VoxoChat.init({ tenantId: '...', getIdentityToken: async () => (await fetch('/chat-token')).text() });
```

Règles :
- Sans jeton : rôle `anonymous`. Jeton invalide ou expiré : erreur 401 `IDENTITY_TOKEN_INVALID`.
- Le rôle est **figé au début de la conversation**. Si la personne change (autre `sub`, connexion, déconnexion), une **nouvelle conversation** démarre : ni droits ni historique ne sont réutilisés.
- Rôles : `^[a-z][a-z0-9_-]{0,31}$`. `claims` : 10 valeurs texte/nombre maximum.
- Un visiteur qui écrit « je suis admin » dans le chat ne change rien : seuls les outils côté serveur décident.

## 3. Créer un connecteur

`POST /api/tenant/data-connectors`

| type | `config` | `credentials` |
|---|---|---|
| `postgres` | `host`, `port`, `database`, `schema` (défaut `public`) | `user`, `password` |
| `mysql` | `host`, `port` (défaut 3306), `database` | `user`, `password` |
| `mongodb` | `host`, `port` (défaut 27017), `database`, `authSource` (optionnel) | `user`, `password` |
| `airtable` | `baseId` | `token` (scopes `data.records:read`, `schema.bases:read`) |
| `notion` | `databaseIds[]` (bases partagées avec l'intégration) | `token` |
| `google_sheets` | `spreadsheetId` (feuille partagée « toute personne avec le lien ») | `apiKey` |

La création teste la connexion et lit le schéma. `POST /:id/refresh` le relit après une migration.

## 4. Politique d'accès (RBAC)

```json
{
  "resources": {
    "orders": { "roles": {
      "customer": { "columns": ["id", "status", "total"], "rowFilter": { "column": "customer_id", "claim": "sub" } },
      "support":  { "columns": ["id", "customer_id", "status", "total"] },
      "admin":    { "columns": "*" }
    } }
  }
}
```

- `columns` : colonnes lisibles **et** filtrables (une colonne cachée ne peut pas servir d'oracle).
- `rowFilter` : condition ajoutée de force (`customer_id = <sub ou claim du jeton>`). Si la valeur manque dans le jeton, l'accès est refusé.
- Rôle ou table absents : accès refusé.

Envoyer via `PUT /:id` (`accessPolicy`). Tester pour un rôle donné : `POST /:id/test` avec `{ "role": "customer", "sub": "c42", "query": { "resource": "orders" } }`.

Les actions API existantes acceptent aussi `allowedRoles: ["admin"]` (vide ou absent = tous).

## 5. Limites actuelles

- MongoDB : connexion directe à un serveur (pas d'URI `mongodb+srv`) ; champs déduits d'un échantillon de 50 documents, objets et tableaux non exposés.
- Pas encore de Google Drive (documents). Un adaptateur = `describe` + `query` dans `services/dataAccess/`.
- Google Sheets : clé d'API, donc feuilles lisibles par lien uniquement ; 5000 lignes lues par requête.
- Écran dashboard : onglet **Agentic → Sources de données** (connexion, politique d'accès par rôle, simulation d'un rôle, secret d'identité). Les mêmes opérations restent disponibles par API.

## Agents multiples

Un tenant peut déclarer plusieurs **agents** (dashboard → Agentic → Agents). Chaque agent a :

- un `slug` stable (ex. `support`, `sales`), choisi à la création et jamais modifié ;
- ses **consignes** (ajoutées au prompt dans un bloc « non fiable », elles ne remplacent jamais les règles de sécurité) ;
- un **modèle** optionnel (sinon celui du compte) ;
- **ses propres sources de données et actions API** : l'agent ne voit que ce qui est coché. Une source hors périmètre est traitée comme inconnue, aussi à l'exécution ;
- un **rôle** (sa fonction, ajoutée au prompt) et des **profils visiteurs autorisés** (`allowedRoles`, rôles du jeton d'identité ; vide = tous, anonymes compris). Un autre profil reçoit `403 AGENT_ROLE_FORBIDDEN` ;
- des **permissions** : lecture des sources (`dataRead`) et appel des actions API (`apiActions`), activables séparément ;
- des **restrictions** sur les données : tables accessibles par source, colonnes toujours masquées (ni lues ni filtrables) et nombre de lignes max par requête. Elles ne font que **réduire** la politique d'accès de la source, jamais l'élargir ;
- un état actif/inactif. Un agent est **par défaut** (le premier créé) ; il est toujours actif et ne peut être ni désactivé ni supprimé tant qu'il l'est.

### Analyses et graphiques

Un agent qui peut lire des données dispose aussi de deux outils, soumis aux **mêmes droits** (rôle, colonnes masquées, tables autorisées, filtre de ligne) :

- `data_aggregate` : totaux, moyennes, minimum, maximum et comptages, regroupés par une ou deux colonnes (une date peut être regroupée par jour, mois ou année). Sur Postgres et MySQL le calcul est fait par la base (exact, sans limite de 50 lignes). Sur MongoDB, Sheets, Airtable et Notion il porte sur un extrait borné (1000 lignes ; 100 pour Airtable et Notion) et le résultat est alors marqué `truncated`, ce que l'agent doit signaler ;
- `render_chart` : l'agent décrit un graphique (barres, courbes ou secteurs) à partir de données déjà lues. Le serveur valide la forme (30 points, 4 séries, valeurs numériques, 3 graphiques par réponse) ; le widget et la page Chat du dashboard le dessinent en SVG. La réponse de l'API contient `charts`. Les SDK mobiles ne l'affichent pas encore.

La permission « Peut tracer des graphiques et analyser les données » se règle par agent (désactivée, `render_chart` disparaît). Un tour d'agent peut enchaîner plusieurs outils : le budget par défaut est de 22 000 jetons et 3 itérations (`AGENT_ACTION_MAX_TOKENS_PER_TURN`, `AGENT_ACTION_MAX_ITERATIONS`).

Choix de l'agent pour un message : `agent` (slug) dans la requête → sinon l'agent déjà utilisé dans la conversation (s'il est encore actif) → sinon l'agent par défaut. Un slug inconnu ou désactivé renvoie `404 AGENT_NOT_FOUND`. Les canaux entrants (WhatsApp, Telegram…) utilisent l'agent par défaut. Sans aucun agent, le comportement historique est conservé (un assistant, toutes les sources).

Le rôle RBAC de l'utilisateur continue de s'appliquer **en plus** : l'agent limite *quelles sources existent* pour lui, la politique d'accès limite *ce que chaque rôle y lit*.

Widget : `VoxoChat.init({ ..., agent: 'support' })`. API : `POST /api/tenant/agents` (CRUD + `POST /:id/default`), migration `20260915000100-create-agents.js`.
