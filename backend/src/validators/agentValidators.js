const Joi = require('joi');

const ids = Joi.array().items(Joi.string().uuid()).max(50);
const base = {
  name: Joi.string().trim().min(1).max(80),
  description: Joi.string().max(300).allow(''),
  instructions: Joi.string().max(4000).allow(''),
  model: Joi.string().max(100).allow('', null),
  isActive: Joi.boolean(),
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
