const postgres = require('./postgresAdapter');
const mysql = require('./mysqlAdapter');
const mongo = require('./mongoAdapter');
const airtable = require('./airtableAdapter');
const notion = require('./notionAdapter');
const sheets = require('./sheetsAdapter');

const ADAPTERS = { postgres, mysql, mongodb: mongo, airtable, notion, google_sheets: sheets };
const TYPES = Object.keys(ADAPTERS);

module.exports = { ADAPTERS, TYPES, get: type => ADAPTERS[type] };
