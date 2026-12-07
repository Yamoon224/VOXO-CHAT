const channelSettingsService = require('../services/channelSettingsService');

async function getChannelsStatus(req, res) {
  try {
    const tenant = req.tenant;

    const data = channelSettingsService.sanitizeChannelStatus(tenant.settings?.channels || {});
    data.messenger.webhookUrl = channelSettingsService.getWebhookUrl(req, 'messenger', tenant.id);
    return res.json({ success: true, data });
  } catch (error) {
    return res.status(400).json({
      success: false,
      error: error.message || 'Impossible de recuperer le statut des canaux',
    });
  }
}

module.exports = {
  getChannelsStatus,
};
