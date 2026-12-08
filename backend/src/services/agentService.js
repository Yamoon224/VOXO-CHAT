// Agents multiples par tenant : chacun a ses consignes, son modèle et SES
// sources (connecteurs de données) et actions API. Un tenant sans aucun agent
// garde l'ancien comportement (un assistant unique avec toutes les sources).
const { Agent, DataConnector, AgentAction, sequelize } = require('../models');
const { AppError } = require('../middleware/errorMiddleware');

const MAX_AGENTS = 20;
const SLUG_PATTERN = /^[a-z][a-z0-9_-]{0,47}$/;

const notFound = () => new AppError('Agent introuvable', 404, { code: 'AGENT_NOT_FOUND' });
const invalid = (message, code) => new AppError(message, 400, { code });

function normalizePermissions(value) {
  return { dataRead: value?.dataRead !== false, apiActions: value?.apiActions !== false, charts: value?.charts !== false, knowledge: value?.knowledge !== false };
}

// Une restriction ne peut viser qu'une source de l'agent (sinon elle serait sans effet et trompeuse).
function normalizeRestrictions(input, connectorIds) {
  const out = {};
  if (input.resources) {
    out.resources = Object.fromEntries(Object.entries(input.resources).filter(([id]) => connectorIds.includes(id)));
  }
  if (input.hiddenColumns) out.hiddenColumns = [...new Set(input.hiddenColumns.map(name => name.trim()).filter(Boolean))];
  if (input.maxRows) out.maxRows = input.maxRows;
  return out;
}

function toPublic(agent) {
  return {
    id: agent.id, slug: agent.slug, name: agent.name, description: agent.description,
    instructions: agent.instructions, model: agent.model, isActive: agent.isActive, isDefault: agent.isDefault,
    role: agent.role || '', allowedRoles: agent.allowedRoles || [],
    permissions: normalizePermissions(agent.permissions), restrictions: agent.restrictions || {},
    connectorIds: agent.connectorIds || [], actionIds: agent.actionIds || [],
    createdAt: agent.createdAt, updatedAt: agent.updatedAt,
  };
}

async function list(tenantId) {
  const agents = await Agent.findAll({ where: { tenantId }, order: [['isDefault', 'DESC'], ['name', 'ASC']] });
  return agents.map(toPublic);
}

async function findOwned(tenantId, id, options = {}) {
  const agent = await Agent.findOne({ where: { tenantId, id }, ...options });
  if (!agent) throw notFound();
  return agent;
}

// Un agent ne peut référencer que des sources/actions de SON tenant.
async function assertOwnedIds(tenantId, model, ids, label) {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return unique;
  const count = await model.count({ where: { tenantId, id: unique } });
  if (count !== unique.length) throw invalid(`${label} inconnu(e) pour ce compte`, 'AGENT_INVALID_REFERENCE');
  return unique;
}

async function normalize(tenantId, input, current = {}) {
  const out = { ...input };
  if (input.connectorIds) out.connectorIds = await assertOwnedIds(tenantId, DataConnector, input.connectorIds, 'Source');
  if (input.actionIds) out.actionIds = await assertOwnedIds(tenantId, AgentAction, input.actionIds, 'Action');
  if (input.permissions) out.permissions = normalizePermissions(input.permissions);
  if (input.allowedRoles) out.allowedRoles = [...new Set(input.allowedRoles)];
  if (input.restrictions) {
    out.restrictions = normalizeRestrictions(input.restrictions, out.connectorIds || input.connectorIds || current.connectorIds || []);
  } else if (input.connectorIds && current.restrictions?.resources) {
    // Retirer une source retire aussi ses restrictions.
    out.restrictions = normalizeRestrictions(current.restrictions, input.connectorIds);
  }
  if (typeof input.model === 'string') out.model = input.model.trim() || null;
  return out;
}

async function create(tenantId, input) {
  return sequelize.transaction(async transaction => {
    const existing = await Agent.findAll({ where: { tenantId }, transaction, lock: transaction.LOCK.UPDATE });
    if (existing.length >= MAX_AGENTS) throw invalid(`Limite de ${MAX_AGENTS} agents atteinte`, 'AGENT_LIMIT');
    if (existing.some(agent => agent.slug === input.slug)) throw invalid('Ce slug est déjà utilisé', 'AGENT_SLUG_TAKEN');
    const data = await normalize(tenantId, input);
    // Le premier agent devient l'agent par défaut ; il doit être actif.
    const first = existing.length === 0;
    const agent = await Agent.create({ ...data, tenantId, isDefault: first, isActive: first ? true : data.isActive !== false }, { transaction });
    return toPublic(agent);
  });
}

async function update(tenantId, id, input) {
  return sequelize.transaction(async transaction => {
    const agent = await findOwned(tenantId, id, { transaction, lock: transaction.LOCK.UPDATE });
    if (input.isActive === false && agent.isDefault) {
      throw invalid("L'agent par défaut ne peut pas être désactivé : choisissez d'abord un autre agent par défaut", 'AGENT_DEFAULT_INACTIVE');
    }
    const { slug, ...rest } = input; // le slug est stable : les clients y sont attachés
    await agent.update(await normalize(tenantId, rest, agent), { transaction });
    return toPublic(agent);
  });
}

async function setDefault(tenantId, id) {
  return sequelize.transaction(async transaction => {
    const agent = await findOwned(tenantId, id, { transaction, lock: transaction.LOCK.UPDATE });
    await Agent.update({ isDefault: false }, { where: { tenantId }, transaction });
    await agent.update({ isDefault: true, isActive: true }, { transaction });
    return toPublic(agent);
  });
}

async function remove(tenantId, id) {
  await sequelize.transaction(async transaction => {
    const agent = await findOwned(tenantId, id, { transaction, lock: transaction.LOCK.UPDATE });
    const others = await Agent.count({ where: { tenantId }, transaction });
    if (agent.isDefault && others > 1) {
      throw invalid("Désignez un autre agent par défaut avant de supprimer celui-ci", 'AGENT_DEFAULT_DELETE');
    }
    await agent.destroy({ transaction });
  });
}

/**
 * Agent à utiliser pour un message : celui demandé (slug) ou l'agent par défaut.
 * Retourne null si le tenant n'a aucun agent (comportement historique).
 */
async function resolve(tenantId, requestedSlug) {
  const slug = requestedSlug ? String(requestedSlug) : null;
  if (slug && !SLUG_PATTERN.test(slug)) throw notFound();
  const agents = await Agent.findAll({ where: { tenantId, isActive: true } });
  if (slug) {
    const match = agents.find(agent => agent.slug === slug);
    if (!match) throw notFound(); // inconnu ou désactivé : même réponse
    return match;
  }
  const total = agents.length || await Agent.count({ where: { tenantId } });
  if (total === 0) return null;
  return agents.find(agent => agent.isDefault) || null;
}

module.exports = { list, create, update, setDefault, remove, resolve, toPublic, MAX_AGENTS, SLUG_PATTERN };
