const agentService = require('../services/agentService');
const { successResponse } = require('../utils/responseUtils');

const wrap = handler => async (req, res, next) => { try { await handler(req, res); } catch (error) { next(error); } };

const list = wrap(async (req, res) => successResponse(res, { agents: await agentService.list(req.tenant.id) }, 'Agents récupérés'));
const create = wrap(async (req, res) => successResponse(res, { agent: await agentService.create(req.tenant.id, req.body) }, 'Agent créé', 201));
const update = wrap(async (req, res) => successResponse(res, { agent: await agentService.update(req.tenant.id, req.params.id, req.body) }, 'Agent mis à jour'));
const makeDefault = wrap(async (req, res) => successResponse(res, { agent: await agentService.setDefault(req.tenant.id, req.params.id) }, 'Agent par défaut mis à jour'));
const remove = wrap(async (req, res) => { await agentService.remove(req.tenant.id, req.params.id); successResponse(res, {}, 'Agent supprimé'); });

module.exports = { list, create, update, makeDefault, remove };
