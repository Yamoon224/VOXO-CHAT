const Joi = require('joi');

const ids = Joi.array().items(Joi.string().uuid()).max(50);
const base = {
  name: Joi.string().trim().min(1).max(80),
  description: Joi.string().max(300).allow(''),
  instructions: Joi.string().max(4000).allow(''),
  model: Joi.string().max(100).allow('', null),
  isActive: Joi.boolean(),
  role: Joi.string().trim().max(80).allow(''),
  // Rôles visiteurs (jeton d'identité) autorisés à parler à cet agent ; vide = tous, y compris anonymes.
  allowedRoles: Joi.array().items(Joi.string().pattern(/^[a-z][a-z0-9_-]{0,31}$/)).max(20),
  permissions: Joi.object({ dataRead: Joi.boolean(), apiActions: Joi.boolean(), charts: Joi.boolean(), knowledge: Joi.boolean() }),
  restrictions: Joi.object({
    // { <connectorId>: ['table', ...] } : limite l'agent à ces ressources pour cette source.
    resources: Joi.object().pattern(Joi.string().uuid(), Joi.array().items(Joi.string().max(128)).max(100)),
    hiddenColumns: Joi.array().items(Joi.string().max(128)).max(100),
    maxRows: Joi.number().integer().min(1).max(50),
  }),
  connectorIds: ids,
  actionIds: ids,
};

const createAgentSchema = Joi.object({
  ...base,
  name: base.name.required(),
  slug: Joi.string().pattern(/^[a-z][a-z0-9_-]{0,47}$/).required(),
});

const updateAgentSchema = Joi.object(base).min(1);

module.exports = { createAgentSchema, updateAgentSchema };
