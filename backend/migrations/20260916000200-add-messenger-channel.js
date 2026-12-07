'use strict';

// Ajoute 'messenger' aux canaux de conversation et d'utilisateur de canal.
module.exports = {
  async up(queryInterface) {
    // ADD VALUE ne peut pas s'exécuter dans une transaction sur les anciennes versions de PostgreSQL.
    await queryInterface.sequelize.query('ALTER TYPE "enum_Conversation_channel" ADD VALUE IF NOT EXISTS \'messenger\'');
    await queryInterface.sequelize.query('ALTER TABLE channel_users DROP CONSTRAINT IF EXISTS channel_users_channel_check');
    await queryInterface.sequelize.query(
      "ALTER TABLE channel_users ADD CONSTRAINT channel_users_channel_check CHECK (channel IN ('web', 'telegram', 'whatsapp', 'messenger'))"
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('ALTER TABLE channel_users DROP CONSTRAINT IF EXISTS channel_users_channel_check');
    await queryInterface.sequelize.query(
      "ALTER TABLE channel_users ADD CONSTRAINT channel_users_channel_check CHECK (channel IN ('web', 'telegram', 'whatsapp'))"
    );
    // Une valeur d'ENUM PostgreSQL ne se retire pas : 'messenger' reste déclaré dans le type.
  },
};
