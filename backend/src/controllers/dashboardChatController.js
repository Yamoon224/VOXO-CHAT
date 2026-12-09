// Historique du Chat du dashboard : les conversations ouvertes par l'utilisateur connecté (identité
// `dashboard:<id>` posée par chatMessageService), avec archivage. Chacun ne voit que les siennes.
const { Op } = require('sequelize');
const {
  Conversation, MessageAttachment, ConversationAlert, CommercialRequest, ConversationLabelAssignment,
  ConversationReadReceipt, ConversationPageVisit, sequelize,
} = require('../models');
const storageService = require('../services/storageService');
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

// Supprime un message (user/assistant) de sa conversation : il disparaît aussi du contexte envoyé à l'IA.
// Le message est retrouvé par son contenu (rôle + texte + rang parmi les doublons) et non par sa position :
// l'écran ne montre pas toujours les mêmes messages que le serveur (réponses d'erreur, envois échoués).
const removeMessage = wrap(async (req, res) => {
  const { role, content } = req.body || {};
  const occurrence = Number.parseInt(req.body?.occurrence ?? 0, 10) || 0;
  if (!['user', 'assistant'].includes(role) || typeof content !== 'string') {
    throw new AppError('Message invalide.', 400, { code: 'MESSAGE_INVALID' });
  }
  const conversation = await Conversation.findOne({
    where: { tenantId: req.tenant.id, sessionId: req.params.sessionId, [Op.and]: [ownerCondition(req)] },
  });
  if (!conversation) throw new AppError('Conversation introuvable.', 404, { code: 'CONVERSATION_NOT_FOUND' });
  const messages = Array.isArray(conversation.messages) ? [...conversation.messages] : [];
  const matches = messages.reduce((found, message, position) => {
    if (message.role === role && message.content === content) found.push(position);
    return found;
  }, []);
  // Rang demandé, ou à défaut le dernier doublon : l'utilisateur vise un message qu'il voit à l'écran.
  const position = matches[occurrence] ?? matches[matches.length - 1];
  if (position === undefined) throw new AppError('Message introuvable.', 404, { code: 'MESSAGE_NOT_FOUND' });
  messages.splice(position, 1);
  await conversation.update({ messages });
  return successResponse(res, { sessionId: conversation.sessionId }, 'Message supprimé');
});

// Supprime définitivement une conversation du Chat (active ou archivée) : au-delà de l'archivage,
// elle disparaît avec ses pièces jointes, y compris du stockage. Irréversible.
const removeSession = wrap(async (req, res) => {
  const conversation = await Conversation.findOne({
    where: { tenantId: req.tenant.id, sessionId: req.params.sessionId, [Op.and]: [ownerCondition(req)] },
  });
  if (!conversation) throw new AppError('Conversation introuvable.', 404, { code: 'CONVERSATION_NOT_FOUND' });
  const where = { conversationId: conversation.id };
  const attachments = await MessageAttachment.findAll({ where: { tenantId: req.tenant.id, ...where }, attributes: ['storageKey'] });
  await sequelize.transaction(async transaction => {
    // Les tables liées partent d'abord : on ne dépend pas de la configuration des clés étrangères.
    await Promise.all([ConversationAlert, CommercialRequest, ConversationLabelAssignment, ConversationReadReceipt, ConversationPageVisit]
      .map(model => model.destroy({ where, transaction })));
    await MessageAttachment.destroy({ where, transaction });
    await conversation.destroy({ transaction });
  });
  // Les fichiers sont retirés après coup, au mieux : un échec laisse un orphelin sans bloquer la suppression.
  await storageService.remove(attachments.map(item => item.storageKey), req.tenant.id);
  return successResponse(res, { sessionId: req.params.sessionId }, 'Conversation supprimée');
});

module.exports = { list, setArchived, removeMessage, removeSession };
