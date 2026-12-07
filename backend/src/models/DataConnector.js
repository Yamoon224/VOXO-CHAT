const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const DataConnector = sequelize.define('DataConnector', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  tenantId: { type: DataTypes.UUID, allowNull: false, field: 'tenant_id', references: { model: 'Tenant', key: 'id' } },
  name: { type: DataTypes.STRING(64), allowNull: false, validate: { is: /^[a-z][a-z0-9_]{0,63}$/ } },
  type: { type: DataTypes.STRING(30), allowNull: false, validate: { isIn: [['postgres', 'mysql', 'mongodb', 'airtable', 'notion', 'google_sheets']] } },
  description: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  config: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
  credentialsEncrypted: { type: DataTypes.TEXT, allowNull: true, field: 'credentials_encrypted' },
  accessPolicy: { type: DataTypes.JSONB, allowNull: false, defaultValue: { resources: {} }, field: 'access_policy' },
  schemaCache: { type: DataTypes.JSONB, allowNull: false, defaultValue: {}, field: 'schema_cache' },
  schemaRefreshedAt: { type: DataTypes.DATE, allowNull: true, field: 'schema_refreshed_at' },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
}, {
  tableName: 'data_connectors',
  timestamps: true,
  underscored: true,
  freezeTableName: true,
  indexes: [{ fields: ['tenant_id', 'name'], unique: true, name: 'data_connector_tenant_name_unique' }],
});

module.exports = DataConnector;
