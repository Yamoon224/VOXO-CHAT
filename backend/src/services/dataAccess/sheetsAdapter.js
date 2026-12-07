// Google Sheets via clé d'API : la feuille doit être partagée « toute personne
// disposant du lien ». Filtrage en mémoire sur au plus MAX_ROWS lignes.
const axios = require('axios');
const { applyQuery } = require('./memoryQuery');

const API = 'https://sheets.googleapis.com/v4/spreadsheets';
const client = axios.create({ timeout: 10000, maxRedirects: 0 });
const MAX_ROWS = 5000;

async function describe(connector, credentials) {
  const id = encodeURIComponent(connector.config.spreadsheetId);
  const meta = await client.get(`${API}/${id}`, { params: { fields: 'sheets.properties.title', key: credentials.apiKey } });
  const resources = {};
  for (const sheet of meta.data.sheets || []) {
    const title = sheet.properties.title;
    const header = await client.get(`${API}/${id}/values/${encodeURIComponent(`'${title}'!1:1`)}`, { params: { key: credentials.apiKey } });
    const names = [...new Set((header.data.values?.[0] || []).map(v => String(v).trim()).filter(Boolean))];
    if (names.length) resources[title] = { columns: names.map(name => ({ name, type: 'text' })) };
  }
  return { resources };
}

async function query(connector, credentials, request) {
  const id = encodeURIComponent(connector.config.spreadsheetId);
  const range = encodeURIComponent(`'${request.resource}'!A1:ZZ${MAX_ROWS}`);
  const { data } = await client.get(`${API}/${id}/values/${range}`, { params: { key: credentials.apiKey } });
  const [header = [], ...lines] = data.values || [];
  const rows = lines.map(line => Object.fromEntries(header.map((name, index) => [String(name).trim(), line[index] ?? null])));
  return applyQuery(rows, request);
}

module.exports = { describe, query };
