const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Agent = sequelize.define('Agent', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  tenantId: { type: DataTypes.UUID, allowNull: false, field: 'tenant_id', references: { model: 'Tenant', key: 'id' } },
  slug: { type: DataTypes.STRING(48), allowNull: false, validate: { is: /^[a-z][a-z0-9_-]{0,47}$/ } },
  name: { type: DataTypes.STRING(80), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  instructions: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  model: { type: DataTypes.STRING(100), allowNull: true },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
  isDefault: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_default' },
  role: { type: DataTypes.STRING(80), allowNull: false, defaultValue: '' },
  allowedRoles: { type: DataTypes.JSONB, allowNull: false, defaultValue: [], field: 'allowed_roles' },
  permissions: { type: DataTypes.JSONB, allowNull: false, defaultValue: { dataRead: true, apiActions: true } },
  restrictions: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
  connectorIds: { type: DataTypes.JSONB, allowNull: false, defaultValue: [], field: 'connector_ids' },
  actionIds: { type: DataTypes.JSONB, allowNull: false, defaultValue: [], field: 'action_ids' },
}, {
  tableName: 'agents',
  timestamps: true,
  underscored: true,
  freezeTableName: true,
  indexes: [{ fields: ['tenant_id', 'slug'], unique: true, name: 'agent_tenant_slug_unique' }],
});

module.exports = Agent;
