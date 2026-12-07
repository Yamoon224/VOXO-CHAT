const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const TenantIdentityKey = sequelize.define('TenantIdentityKey', {
  tenantId: { type: DataTypes.UUID, primaryKey: true, field: 'tenant_id', references: { model: 'Tenant', key: 'id' } },
  secretEncrypted: { type: DataTypes.TEXT, allowNull: false, field: 'secret_encrypted' },
}, {
  tableName: 'tenant_identity_keys',
  timestamps: true,
  underscored: true,
  freezeTableName: true,
});

module.exports = TenantIdentityKey;
