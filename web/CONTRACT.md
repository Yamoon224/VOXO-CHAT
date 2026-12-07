# Contrat web

Ce document complète `mobile/CONTRACT.md`, qui décrit les endpoints `/widget/*` (formes de requête et
de réponse, WebSocket, limites). Tout ce qui y est dit s'applique au widget web, sauf ce qui suit.

## Authentification et origine
- Header `X-Tenant-ID` (UUID v4) sur chaque requête REST ; `tenantId` en query sur le WebSocket.
- Le navigateur envoie `Origin` : le serveur le confronte à la liste de domaines du tenant
  (`widgetOriginGuard`). Avec `enforceDomains` activé, un domaine non listé reçoit `403 ORIGIN_NOT_ALLOWED` ;
  sinon l'écart est seulement journalisé. Sans `Origin` (client natif), ce garde ne s'applique pas.
- Pas de `X-App-Id` côté web : c'est le pendant mobile de la liste de domaines.
- Routes publiques : jamais de JWT du tableau de bord dans le widget.

## Intégration du widget
```html
<script async src="https://api.exemple.com/widget.js" data-tenant-id="<uuid>" data-locale="fr"></script>
```
Attributs `data-*` : `data-tenant-id`, `data-api-url` (déduit de l'URL du script par défaut), `data-locale` (`fr`/`en`).
Les autres options passent par `window.ChatBotConfig` (voir `web/widget/README.md`).

## Identité et rôle (RBAC)
Même mécanisme que le mobile (voir `mobile/CONTRACT.md`, « Identité et rôle »). Côté widget :
```js
window.ChatBotConfig = {
  tenantId: '<uuid>',
  // chaîne fixe, ou fonction (éventuellement asynchrone) relue avant CHAQUE message
  getIdentityToken: async () => (await fetch('/chat-token', { credentials: 'include' })).text(),
}
```
- Le jeton est un JWT HS256 signé par le **backend du site** avec le secret d'identité du tenant ;
  jamais de secret dans le navigateur.
- Absent, vide ou fournisseur en échec : visiteur `anonymous`. Jeton invalide : `401 IDENTITY_TOKEN_INVALID`.
- Le rôle est figé au début de la conversation ; un changement de personne ouvre une nouvelle conversation
  (le widget gère le changement de `sessionId` comme n'importe quelle réponse).

## Stockage navigateur
- `localStorage` (par tenant) : session courante, profil de pré-chat, langue, historique des conversations
  closes (30 jours). Effacé avec les données du navigateur ; non partagé entre appareils.
- Le jeton d'identité n'est **jamais** stocké par le widget.

## Tableau de bord
- API : `/api/tenant/*` et `/api/auth/*`, authentifiées par JWT (accès + rafraîchissement par `/auth/refresh-token`).
- Permissions par ressource (`conversations`, `knowledge`, `company`, `analytics`, `agentic`), miroir de
  `backend/src/config/permissions.js` dans `web/dashboard/src/lib/permissions.mjs` : les deux doivent évoluer ensemble.
