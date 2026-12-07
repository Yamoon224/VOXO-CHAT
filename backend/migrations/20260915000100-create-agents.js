'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('agents', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, allowNull: false, primaryKey: true },
      tenant_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'Tenant', key: 'id' }, onDelete: 'CASCADE' },
      // Identifiant stable choisi par le client (widget/SDK : paramètre `agent`).
      slug: { type: Sequelize.STRING(48), allowNull: false },
      name: { type: Sequelize.STRING(80), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: false, defaultValue: '' },
      // Consignes propres à cet agent, ajoutées au prompt (bloc « non fiable »).
      instructions: { type: Sequelize.TEXT, allowNull: false, defaultValue: '' },
      // Modèle LLM propre à l'agent ; NULL = modèle du tenant.
      model: { type: Sequelize.STRING(100), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      is_default: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      // Sources et actions API accessibles à cet agent (listes d'ids ; [] = aucune).
      connector_ids: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
      action_ids: { type: Sequelize.JSONB, allowNull: false, defaultValue: [] },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('agents', ['tenant_id', 'slug'], { unique: true, name: 'agent_tenant_slug_unique' });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('agents');
  },
};
