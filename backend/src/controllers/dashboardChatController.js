// Historique du Chat du dashboard : les conversations ouvertes par l'utilisateur connecté (identité
// `dashboard:<id>` posée par chatMessageService), avec archivage. Chacun ne voit que les siennes.
const { Op } = require('sequelize');
const { Conversation, sequelize } = require('../models');
const { AppError } = require('../middleware/errorMiddleware');
const { successResponse } = require('../utils/responseUtils');

const LIST_LIMIT = 100;
const wrap = handler => async (req, res, next) => { try { await handler(req, res); } catch (error) { next(error); } };

const ownerSub = req => `dashboard:${req.user.id}`;
const ownerCondition = req => sequelize.literal(`metadata->'verifiedIdentity'->>'sub' = ${sequelize.escape(ownerSub(req))}`);
const archivedCondition = archived => sequelize.literal(`COALESCE(metadata->>'archived', 'false') = '${archived ? 'true' : 'false'}'`);

function preview(text, max) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function toItem(conversation) {
  const messages = Array.isArray(conversation.messages) ? conversation.messages : [];
  const visible = messages.filter(message => message.role === 'user' || message.role === 'assistant');
  const firstUser = visible.find(message => message.role === 'user');
  const last = visible[visible.length - 1];
  return {
    sessionId: conversation.sessionId,
    title: conversation.title || preview(firstUser?.content, 60) || null,
    lastMessage: preview(last?.content, 90),
    messageCount: visible.length,
    agent: conversation.metadata?.agentSlug || null,
    archived: conversation.metadata?.archived === true,
    updatedAt: conversation.updatedAt,
  };
}

const list = wrap(async (req, res) => {
  const archived = req.query.archived === 'true';
  const rows = await Conversation.findAll({
    where: { tenantId: req.tenant.id, [Op.and]: [ownerCondition(req), archivedCondition(archived)] },
    attributes: ['sessionId', 'title', 'messages', 'metadata', 'updatedAt'],
    order: [['updatedAt', 'DESC']],
    limit: LIST_LIMIT,
  });
  return successResponse(res, { sessions: rows.map(toItem) }, 'Conversations du chat');
});

const setArchived = wrap(async (req, res) => {
  const archived = req.body?.archived !== false;
  const conversation = await Conversation.findOne({
    where: { tenantId: req.tenant.id, sessionId: req.params.sessionId, [Op.and]: [ownerCondition(req)] },
  });
  if (!conversation) throw new AppError('Conversation introuvable.', 404, { code: 'CONVERSATION_NOT_FOUND' });
  const metadata = { ...(conversation.metadata || {}), archived };
  if (archived) metadata.archivedAt = new Date().toISOString(); else delete metadata.archivedAt;
  await conversation.update({ metadata });
  return successResponse(res, { sessionId: conversation.sessionId, archived }, archived ? 'Conversation archivée' : 'Conversation restaurée');
});

module.exports = { list, setArchived };
