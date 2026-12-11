const Joi = require('joi');
const { TYPES } = require('../services/dataAccess');

const ROLE = /^[a-z][a-z0-9_-]{0,31}$/;
const COLUMN = Joi.string().max(128);

const roleRule = Joi.object({
  columns: Joi.alternatives().try(Joi.string().valid('*'), Joi.array().items(COLUMN).min(1).max(100)).required(),
  rowFilter: Joi.object({ column: COLUMN.required(), claim: Joi.string().pattern(/^[a-zA-Z_][a-zA-Z0-9_]{0,31}$/).required() }),
});

const accessPolicy = Joi.object({
  default: Joi.string().valid('open', 'closed'),
  resources: Joi.object().pattern(Joi.string().max(128), Joi.object({
    roles: Joi.object().pattern(Joi.string().pattern(ROLE), roleRule).max(20).required(),
  })).max(100).required(),
});

const base = {
  name: Joi.string().pattern(/^[a-z][a-z0-9_]{0,63}$/),
  description: Joi.string().max(300).allow(''),
  config: Joi.object().unknown(true),
  credentials: Joi.object().pattern(Joi.string(), Joi.string().max(4096).allow('')),
  accessPolicy,
  isActive: Joi.boolean(),
};

const createDataConnectorSchema = Joi.object({
  ...base,
  name: base.name.required(),
  type: Joi.string().valid(...TYPES).required(),
  config: base.config.required(),
  credentials: base.credentials.required(),
});

const testDataConnectorSchema = Joi.object({ type: createDataConnectorSchema.extract('type'), config: base.config.required(), credentials: base.credentials.required(), name: base.name, description: base.description });

const updateDataConnectorSchema = Joi.object(base).min(1);

module.exports = { createDataConnectorSchema, testDataConnectorSchema, updateDataConnectorSchema };
