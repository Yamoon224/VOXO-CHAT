'use strict';

// La table des utilisateurs s'appelle "User" (nom par défaut du modèle Sequelize). La colonne peut déjà
// exister si la base a été créée par sync() : on ne l'ajoute alors pas une seconde fois.
const TABLE = 'User';

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable(TABLE);
    if (columns.avatar_storage_key) return;
    await queryInterface.addColumn(TABLE, 'avatar_storage_key', {
      type: Sequelize.STRING(500), allowNull: true,
    });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn(TABLE, 'avatar_storage_key');
  },
};
