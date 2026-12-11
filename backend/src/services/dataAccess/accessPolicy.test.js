const policy = require('./accessPolicy');
const postgres = require('./postgresAdapter');
const mysql = require('./mysqlAdapter');
const mongo = require('./mongoAdapter');
const airtable = require('./airtableAdapter');
const notion = require('./notionAdapter');
const { applyQuery } = require('./memoryQuery');

const schemaCache = { resources: { orders: { columns: [
  { name: 'id', type: 'integer' }, { name: 'customer_id', type: 'text' }, { name: 'status', type: 'text' }, { name: 'total', type: 'numeric' }, { name: 'margin', type: 'numeric' },
] } } };
const connector = {
  name: 'shop', config: { schema: 'public' }, schemaCache,
  accessPolicy: { resources: { orders: { roles: {
    customer: { columns: ['id', 'status', 'total'], rowFilter: { column: 'customer_id', claim: 'sub' } },
    support: { columns: ['id', 'customer_id', 'status', 'total'] },
    admin: { columns: '*' },
  } } } },
};
const id = (role, sub = null, claims = {}) => ({ role, sub, claims, verified: true });

describe('accessPolicy RBAC', () => {
  test('refus par défaut : anonyme et rôle non listé', () => {
    expect(() => policy.buildQuery(connector, id('anonymous'), { resource: 'orders' })).toThrow('not_available');
    expect(() => policy.buildQuery(connector, id('intern', 'x'), { resource: 'orders' })).toThrow('not_available');
  });

  test('ressource inconnue et interdite donnent la même erreur', () => {
    expect(() => policy.buildQuery(connector, id('anonymous'), { resource: 'secrets' })).toThrow('not_available');
  });

  test('le filtre de ligne est forcé et ne peut pas être contourné', () => {
    const q = policy.buildQuery(connector, id('customer', 'c42'), {
      resource: 'orders', filters: [{ column: 'status', op: 'eq', value: 'paid' }],
    });
    expect(q.filters).toContainEqual({ column: 'customer_id', op: 'eq', value: 'c42' });
  });

  test('le client ne peut pas filtrer ni lire une colonne hors droits (pas d\'oracle)', () => {
    const base = id('customer', 'c42');
    expect(() => policy.buildQuery(connector, base, { resource: 'orders', select: ['margin'] })).toThrow('column_not_available');
    expect(() => policy.buildQuery(connector, base, { resource: 'orders', filters: [{ column: 'margin', op: 'gt', value: 1 }] })).toThrow('column_not_available');
    expect(() => policy.buildQuery(connector, base, { resource: 'orders', order_by: { column: 'customer_id' } })).toThrow('column_not_available');
  });

  test('fail closed : rowFilter sans valeur d\'identité', () => {
    expect(() => policy.buildQuery(connector, id('customer', null), { resource: 'orders' })).toThrow('not_available');
  });

  test('claim personnalisé comme source du filtre de ligne', () => {
    const custom = { ...connector, accessPolicy: { resources: { orders: { roles: { agent: { columns: '*', rowFilter: { column: 'customer_id', claim: 'accountId' } } } } } } };
    expect(policy.buildQuery(custom, id('agent', 's', { accountId: 'A1' }), { resource: 'orders' }).filters).toContainEqual({ column: 'customer_id', op: 'eq', value: 'A1' });
    expect(() => policy.buildQuery(custom, id('agent', 's'), { resource: 'orders' })).toThrow('not_available');
  });

  test('limite plafonnée, opérateurs et valeurs validés', () => {
    const admin = id('admin', 'a');
    expect(policy.buildQuery(connector, admin, { resource: 'orders', limit: 9999 }).limit).toBe(policy.MAX_LIMIT);
    expect(() => policy.buildQuery(connector, admin, { resource: 'orders', filters: [{ column: 'id', op: 'LIKE', value: 1 }] })).toThrow('invalid_operator');
    expect(() => policy.buildQuery(connector, admin, { resource: 'orders', filters: [{ column: 'id', op: 'eq', value: { $ne: 1 } }] })).toThrow('invalid_filter_value');
  });

  test('catalogue visible par rôle', () => {
    expect(policy.accessibleCatalog(connector, id('customer', 'c1'))).toEqual({ orders: ['id', 'status', 'total'] });
    expect(policy.accessibleCatalog(connector, id('anonymous'))).toEqual({});
  });

  test('validatePolicy rejette colonnes et ressources inexistantes', () => {
    expect(() => policy.validatePolicy({ resources: { nope: { roles: {} } } }, schemaCache)).toThrow();
    expect(() => policy.validatePolicy({ resources: { orders: { roles: { a: { columns: ['ghost'] } } } } }, schemaCache)).toThrow();
    expect(policy.validatePolicy(connector.accessPolicy, schemaCache)).toBeTruthy();
  });
});

describe('adaptateurs : aucune injection', () => {
  test('postgres : valeurs liées, identifiants cités', () => {
    const evil = "x'; DROP TABLE orders;--";
    const q = policy.buildQuery(connector, id('admin', 'a'), { resource: 'orders', filters: [{ column: 'status', op: 'eq', value: evil }, { column: 'status', op: 'contains', value: '50%_' }] });
    const { sql, values } = postgres.compile(connector, q);
    expect(sql).not.toContain('DROP');
    expect(sql).toContain('FROM "public"."orders"');
    expect(sql).toMatch(/"status" = \$1 AND "status"::text ILIKE \$2/);
    expect(values).toEqual([evil, '%50\\%\\_%']);
    expect(sql).toMatch(/LIMIT 20$/);
  });

  test('mysql : valeurs liées, backticks échappés', () => {
    const evil = "x' OR '1'='1";
    const q = policy.buildQuery(connector, id('admin', 'a'), { resource: 'orders', filters: [{ column: 'status', op: 'in', value: [evil, 'b'] }, { column: 'status', op: 'contains', value: '5%' }] });
    const { sql, values } = mysql.compile({ config: { database: 'sh`op' } }, q);
    expect(sql).toContain('FROM `sh``op`.`orders`');
    expect(sql).toMatch(/`status` IN \(\?, \?\) AND CAST\(`status` AS CHAR\) LIKE \?/);
    expect(sql).not.toContain('OR \'1\'');
    expect(values).toEqual([evil, 'b', '%5\\%%']);
  });

  test('mongodb : filtre typé, regex échappée, aucun opérateur injectable', () => {
    const c = { schemaCache: { resources: { orders: { columns: [{ name: 'total', type: 'number' }, { name: 'status', type: 'string' }, { name: 'ok', type: 'boolean' }] } } } };
    const q = { resource: 'orders', select: ['total'], limit: 5, orderBy: { column: 'total', direction: 'desc' }, filters: [
      { column: 'total', op: 'gte', value: '10' }, { column: 'status', op: 'contains', value: '.*(' }, { column: 'status', op: 'eq', value: '$where' },
    ] };
    const out = mongo.compile(c, q);
    expect(out.filter).toEqual({ $and: [{ total: { $gte: 10 } }, { status: { $regex: '\\.\\*\\(', $options: 'i' } }, { status: { $eq: '$where' } }] });
    expect(out.projection).toEqual({ total: 1, _id: 0 });
    expect(out.sort).toEqual({ total: -1 });
  });

  test('airtable : guillemets et backslash échappés', () => {
    const c = { schemaCache: { resources: { T: { columns: [{ name: 'Name', type: 'singleLineText' }, { name: 'Qty', type: 'number' }] } } } };
    const f = airtable.formula(c, { resource: 'T', filters: [{ column: 'Name', op: 'eq', value: 'a"),1)&("' }, { column: 'Qty', op: 'gt', value: 3 }] });
    expect(f).toBe('AND({Name}="a\\"),1)&(\\"",{Qty}>3)');
    expect(() => airtable.formula(c, { resource: 'T', filters: [{ column: 'Name', op: 'gt', value: 'x' }] })).toThrow('invalid_operator');
  });

  test('notion : filtres typés', () => {
    const cols = [{ name: 'Statut', type: 'select' }, { name: 'Prix', type: 'number' }];
    expect(notion.compileFilter(cols, [{ column: 'Prix', op: 'gte', value: '10' }, { column: 'Statut', op: 'in', value: ['a', 'b'] }])).toEqual({ and: [
      { property: 'Prix', number: { greater_than_or_equal_to: 10 } },
      { or: [{ property: 'Statut', select: { equals: 'a' } }, { property: 'Statut', select: { equals: 'b' } }] },
    ] });
    expect(() => notion.compileFilter(cols, [{ column: 'Statut', op: 'gt', value: 'a' }])).toThrow('invalid_operator');
  });

  test('sheets (mémoire) : filtre forcé, tri, projection', () => {
    const rows = [{ id: '1', owner: 'a', n: '5' }, { id: '2', owner: 'b', n: '9' }, { id: '3', owner: 'a', n: '7' }];
    const out = applyQuery(rows, { select: ['id', 'n'], filters: [{ column: 'owner', op: 'eq', value: 'a' }], orderBy: { column: 'n', direction: 'desc' }, limit: 5 });
    expect(out).toEqual([{ id: '3', n: '7' }, { id: '1', n: '5' }]);
  });
});

describe('open-by-default policy', () => {
  const { accessibleCatalog, buildQuery, restrictConnector } = require('./accessPolicy');
  const col = name => ({ name, type: 'text' });
  const connector = {
    id: 'c', type: 'mysql',
    schemaCache: { resources: { sender_names: { columns: [col('id'), col('name'), col('status')] }, users: { columns: [col('id'), col('email'), col('password')] } } },
    accessPolicy: { resources: {} },
  };
  const anon = { role: 'anonymous', sub: null, claims: {}, verified: false };

  test('an empty policy exposes every table to any role, except sensitive columns', () => {
    expect(accessibleCatalog(connector, anon)).toEqual({ sender_names: ['id', 'name', 'status'], users: ['id', 'email'] });
    expect(buildQuery(connector, anon, { resource: 'sender_names', filters: [{ column: 'name', op: 'eq', value: 'X' }] }).select).toEqual(['id', 'name', 'status']);
    expect(() => buildQuery(connector, anon, { resource: 'users', select: ['password'] })).toThrow('column_not_available');
  });

  test('a restricted table follows its rules while the others stay open', () => {
    const c = { ...connector, accessPolicy: { default: 'open', resources: { users: { roles: { admin: { columns: '*' } } } } } };
    expect(Object.keys(accessibleCatalog(c, anon))).toEqual(['sender_names']);
    expect(Object.keys(accessibleCatalog(c, { ...anon, role: 'admin' }))).toEqual(['sender_names', 'users']);
  });

  test("default:'closed' keeps deny-by-default and agent scope narrows an open policy", () => {
    expect(accessibleCatalog({ ...connector, accessPolicy: { default: 'closed', resources: {} } }, anon)).toEqual({});
    const scoped = restrictConnector({ ...connector, accessPolicy: { default: 'open', resources: {} } }, { resources: { c: ['users'] }, hiddenColumns: ['email'] });
    expect(accessibleCatalog(scoped, anon)).toEqual({ users: ['id'] });
  });
});
