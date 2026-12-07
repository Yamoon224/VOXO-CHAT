const channelStatusController = require('./channelStatusController');
const telegramChannelController = require('./telegramChannelController');
const telegramWebhookController = require('./telegramWebhookController');
const whatsappChannelController = require('./whatsappChannelController');
const whatsappWebhookController = require('./whatsappWebhookController');
const messengerChannelController = require('./messengerChannelController');
const messengerWebhookController = require('./messengerWebhookController');

module.exports = {
  ...channelStatusController,
  ...telegramChannelController,
  ...telegramWebhookController,
  ...whatsappChannelController,
  ...whatsappWebhookController,
  ...messengerChannelController,
  ...messengerWebhookController,
};
