# VOXO Chat

Chatbot SaaS multi-tenant : un backend, un tableau de bord, un widget web, un plugin WordPress et quatre SDK mobiles.

```
voxo-chat/
├── backend/                  # API Express + Sequelize (Postgres), WebSocket, RAG, agent
├── web/                      # Tout ce qui tourne dans un navigateur
│   ├── dashboard/            # Tableau de bord Next.js (ex-« frontend »)
│   ├── widget/               # Widget de chat embarqué (JS vanilla, bundle unique widget.js)
│   ├── wordpress-plugin/     # Plugin WordPress / WooCommerce
│   ├── WEB.md                # Référence d'implémentation du volet web
│   ├── CONTRACT.md           # Contrat web (complète mobile/CONTRACT.md)
│   └── WIDGET.md             # Règles propres au widget
├── mobile/                   # SDK d'intégration natifs
│   ├── flutter/  android/  ios/  react-native/
│   ├── MOBILE.md             # Référence d'implémentation du volet mobile
│   └── CONTRACT.md           # Contrat API /widget/* (fait autorité pour web et mobile)
├── shared/                   # Règles partagées (fichiers, domaines, applications autorisées, markdown)
├── docs/                     # Guides : déploiement, canaux, actions agentiques, connecteurs de données…
└── docker-compose.yml        # frontend (web/dashboard) + backend (+ widget compilé) + redis
```

## Démarrage

```bash
cd backend && npm install && npm run dev            # API
cd web/dashboard && npm install && npm run dev      # tableau de bord
cd web/widget && npm install && npm run build:copy  # compile le widget et le copie dans backend/public
```

Le nom de service `frontend` de `docker-compose.yml` est conservé (il sert de nom de domaine dans Dokploy) ; il construit `web/dashboard`.

## Pour aller plus loin

- Déploiement : [docs/DOKPLOY_DEPLOYMENT.md](docs/DOKPLOY_DEPLOYMENT.md)
- Web : [web/WEB.md](web/WEB.md) · Mobile : [mobile/MOBILE.md](mobile/MOBILE.md)
- Sources de données et rôles : [docs/data-connectors.md](docs/data-connectors.md)
