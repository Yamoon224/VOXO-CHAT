require('dotenv').config();

const sharedConfig = {
  use_env_variable: 'DATABASE_URL',
  dialect: 'postgres',
  logging: false,
  // Même règle que l'application : SSL en production, sauf DB_SSL=false (base locale sans TLS).
  dialectOptions:
    process.env.NODE_ENV === 'production' && process.env.DB_SSL !== 'false'
      ? { ssl: { require: true, rejectUnauthorized: false } }
      : {},
};

module.exports = {
  development: sharedConfig,
  test: sharedConfig,
  production: sharedConfig,
};
