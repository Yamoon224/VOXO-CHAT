const chatMessageService = require('../services/chatMessageService');
const { buildClientContext } = require('../services/clientContextService');
const { successResponse } = require('../utils/responseUtils');

async function sendMessage(req, res, next) {
  try {
    const data = await chatMessageService.processMessage({
      tenant: req.tenant,
      payload: req.body,
      // Membre connecté du tenant qui teste depuis le dashboard : jamais déduit du seul corps de la requête.
      dashboardUser: req.body?.dashboardTest === true && req.user ? req.user : null,
      requestMetadata: await buildClientContext(req),
    });
    const message = data.idempotentReplay
      ? 'Message déjà traité'
      : 'Message traité avec succès';
    return successResponse(res, data, message);
  } catch (error) {
    return next(error);
  }
}

module.exports = { sendMessage };
