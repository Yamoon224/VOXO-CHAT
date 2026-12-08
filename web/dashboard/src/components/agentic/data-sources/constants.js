import { Database, FileSpreadsheet, Leaf, NotebookText, Table2 } from 'lucide-react'

// Champs de saisie : [clé, section d'API, placeholder, requis, secret]
const field = (key, section, placeholder = '', { required = true, secret = false } = {}) => ({ key, section, placeholder, required, secret })

// Types dont la connexion passe par TLS : l'utilisateur peut assouplir la vérification du certificat.
export const TLS_TYPES = ['postgres', 'mysql', 'mongodb']

export const TYPES = {
  postgres: { label: 'PostgreSQL', icon: Database, fields: [field('host', 'config', 'db.example.com'), field('port', 'config', '5432', { required: false }), field('database', 'config', 'shop'), field('schema', 'config', 'public', { required: false }), field('user', 'credentials', 'readonly_user'), field('password', 'credentials', '', { secret: true, required: false })] },
  mysql: { label: 'MySQL / MariaDB', icon: Database, fields: [field('host', 'config', 'db.example.com'), field('port', 'config', '3306', { required: false }), field('database', 'config', 'shop'), field('user', 'credentials', 'readonly_user'), field('password', 'credentials', '', { secret: true, required: false })] },
  mongodb: { label: 'MongoDB', icon: Leaf, fields: [field('host', 'config', 'mongo.example.com'), field('port', 'config', '27017', { required: false }), field('database', 'config', 'shop'), field('authSource', 'config', 'admin', { required: false }), field('user', 'credentials', 'readonly_user'), field('password', 'credentials', '', { secret: true, required: false })] },
  airtable: { label: 'Airtable', icon: Table2, fields: [field('baseId', 'config', 'appXXXXXXXXXXXXXX'), field('token', 'credentials', 'patXXXX…', { secret: true })] },
  notion: { label: 'Notion', icon: NotebookText, fields: [field('databaseIds', 'config', 'id1, id2'), field('token', 'credentials', 'secret_…', { secret: true })] },
  google_sheets: { label: 'Google Sheets', icon: FileSpreadsheet, fields: [field('spreadsheetId', 'config', '1AbC…'), field('apiKey', 'credentials', 'AIza…', { secret: true })] },
}

// Couleur d'accent de l'icône de chaque type de source.
export const TYPE_COLORS = {
  postgres: 'text-sky-700',
  mysql: 'text-orange-600',
  mongodb: 'text-green-600',
  airtable: 'text-amber-500',
  notion: 'text-slate-900',
  google_sheets: 'text-emerald-600'
}

export const TYPE_ORDER = Object.keys(TYPES)

// Rôles proposés par défaut dans l'éditeur (saisie libre toujours possible).
export const SUGGESTED_ROLES = ['customer', 'member', 'support', 'manager', 'admin']

// Colonnes à ne jamais exposer sans y penser : signalées dans l'éditeur.
const SECRET_COLUMN = /(pass(word)?|pwd|secret|token|api[_-]?key|hash|salt|otp|cvv|iban|card|ssn)/i
const PERSONAL_COLUMN = /(e[-_]?mail|phone|tel|mobile|address|adresse|birth|naissance|salary|salaire|margin|marge|cost|cout|coût)/i
export function columnRisk(name) {
  if (SECRET_COLUMN.test(name)) return 'secret'
  if (PERSONAL_COLUMN.test(name)) return 'personal'
  return null
}

export const ROLE_PATTERN = /^[a-z][a-z0-9_-]{0,31}$/

export function policyStats(policy) {
  const resources = Object.values(policy?.resources || {})
  const roles = new Set(resources.flatMap(resource => Object.keys(resource.roles || {})))
  return { tables: resources.filter(resource => Object.keys(resource.roles || {}).length).length, roles: [...roles] }
}
