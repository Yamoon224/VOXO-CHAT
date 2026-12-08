const dataConnectorService = require('../services/dataConnectorService');
const dataToolService = require('../services/dataToolService');
const identityService = require('../services/identityService');
const { ROLE_PATTERN } = identityService;
const { AppError } = require('../middleware/errorMiddleware');
const { successResponse } = require('../utils/responseUtils');

const wrap = handler => async (req, res, next) => { try { await handler(req, res); } catch (error) { next(error); } };

const list = wrap(async (req, res) => successResponse(res, { connectors: await dataConnectorService.list(req.tenant.id) }, 'Connecteurs récupérés'));
const create = wrap(async (req, res) => successResponse(res, { connector: await dataConnectorService.create(req.tenant.id, req.body) }, 'Connecteur créé', 201));
const testConnection = wrap(async (req, res) => successResponse(res, await dataConnectorService.testConnection(req.body), 'Connexion réussie'));
const update = wrap(async (req, res) => successResponse(res, { connector: await dataConnectorService.update(req.tenant.id, req.params.id, req.body) }, 'Connecteur mis à jour'));
const refresh = wrap(async (req, res) => successResponse(res, { connector: await dataConnectorService.refreshSchema(req.tenant.id, req.params.id) }, 'Schéma actualisé'));
const remove = wrap(async (req, res) => { await dataConnectorService.remove(req.tenant.id, req.params.id); successResponse(res, {}, 'Connecteur supprimé'); });

// Simule une requête pour un rôle donné : permet au propriétaire de vérifier sa politique RBAC.
const test = wrap(async (req, res) => {
  const connector = await dataConnectorService.findOwned(req.tenant.id, req.params.id);
  const { role = 'anonymous', sub = null, claims = {}, query = {} } = req.body || {};
  if (role !== 'anonymous' && !ROLE_PATTERN.test(role)) throw new AppError('Rôle invalide', 400, { code: 'INVALID_ROLE' });
  const identity = { role, sub, claims: identityService.sanitizeClaims(claims), verified: false };
  const result = await dataToolService.execute({ tenantId: req.tenant.id, identity, name: dataToolService.TOOL_QUERY, args: { ...query, source: connector.name } });
  successResponse(res, { result }, 'Connecteur testé');
});

const identityStatus = wrap(async (req, res) => successResponse(res, { configured: await identityService.hasSecret(req.tenant.id) }, 'Statut'));
// Le secret n'est affiché qu'ici, une seule fois ; rotation = invalide tous les jetons existants.
const rotateIdentitySecret = wrap(async (req, res) => successResponse(res, { secret: await identityService.rotateSecret(req.tenant.id) }, "Secret d'identité généré", 201));

module.exports = { testConnection, list, create, update, refresh, remove, test, identityStatus, rotateIdentitySecret };
