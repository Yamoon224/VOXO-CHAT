'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('data_connectors', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, allowNull: false, primaryKey: true },
      tenant_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'Tenant', key: 'id' }, onDelete: 'CASCADE' },
      // Nom exposé au LLM (paramètre `source`).
      name: { type: Sequelize.STRING(64), allowNull: false },
      type: { type: Sequelize.STRING(30), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: false, defaultValue: '' },
      // Configuration non secrète (hôte, base, ids de tables...).
      config: { type: Sequelize.JSONB, allowNull: false, defaultValue: {} },
      // JSON chiffré AES-256-GCM (mot de passe DB, token API...). Jamais en clair.
      credentials_encrypted: { type: Sequelize.TEXT, allowNull: true },
      // Politique RBAC : { resources: { <table>: { roles: { <role>: { columns, rowFilter } } } } }. Refus par défaut.
      access_policy: { type: Sequelize.JSONB, allowNull: false, defaultValue: { resources: {} } },
      // Schéma introspecté : liste blanche des identifiants réels utilisables dans les requêtes.
      schema_cache: { type: Sequelize.JSONB, allowNull: false, defaultValue: {} },
      schema_refreshed_at: { type: Sequelize.DATE, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('data_connectors', ['tenant_id', 'name'], { unique: true, name: 'data_connector_tenant_name_unique' });

    await queryInterface.createTable('tenant_identity_keys', {
      tenant_id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, references: { model: 'Tenant', key: 'id' }, onDelete: 'CASCADE' },
      // Secret HS256 partagé avec le backend du client pour signer les jetons d'identité.
      secret_encrypted: { type: Sequelize.TEXT, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });

    // RBAC des actions API existantes : NULL = tous les rôles.
    await queryInterface.addColumn('agent_actions', 'allowed_roles', { type: Sequelize.JSONB, allowNull: true });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn('agent_actions', 'allowed_roles');
    await queryInterface.dropTable('tenant_identity_keys');
    await queryInterface.dropTable('data_connectors');
  },
};
