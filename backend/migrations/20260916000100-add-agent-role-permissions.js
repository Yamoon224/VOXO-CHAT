'use strict';

// Rôle (fonction), rôles visiteurs autorisés, permissions et restrictions d'accès aux données par agent.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('agents', 'role', { type: Sequelize.STRING(80), allowNull: false, defaultValue: '' });
    await queryInterface.addColumn('agents', 'allowed_roles', { type: Sequelize.JSONB, allowNull: false, defaultValue: [] });
    await queryInterface.addColumn('agents', 'permissions', { type: Sequelize.JSONB, allowNull: false, defaultValue: { dataRead: true, apiActions: true } });
    await queryInterface.addColumn('agents', 'restrictions', { type: Sequelize.JSONB, allowNull: false, defaultValue: {} });
  },
  async down(queryInterface) {
    for (const column of ['restrictions', 'permissions', 'allowed_roles', 'role']) await queryInterface.removeColumn('agents', column);
  },
};
