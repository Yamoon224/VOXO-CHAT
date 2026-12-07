// Régression : l'introspection à la création ne doit JAMAIS écrire en base seule
// (un update() sur un connecteur non enregistré l'insérait sans tenant_id).
const mockRows = [];
jest.mock('../models', () => ({
  DataConnector: {
    count: jest.fn(async () => 0),
    build: jest.fn(values => {
      const instance = {
        ...values,
        id: 'c1',
        set: jest.fn(function set(patch) { Object.assign(this, patch); }),
        update: jest.fn(),
        save: jest.fn(async function save() { mockRows.push({ ...this }); return this; }),
      };
      return instance;
    }),
    findOne: jest.fn(),
  },
}));
jest.mock('../utils/cryptoUtils', () => ({ encrypt: v => `enc:${v}`, decrypt: v => v.replace('enc:', '') }));
jest.mock('./dataAccess', () => ({
  get: jest.fn(() => ({ describe: jest.fn(async () => ({ resources: { orders: { columns: [{ name: 'id', type: 'integer' }, { name: 'status', type: 'text' }] } } })) })),
  TYPES: ['postgres'],
}));

const { DataConnector } = require('../models');
const service = require('./dataConnectorService');

beforeEach(() => { mockRows.length = 0; jest.clearAllMocks(); });

test('création : une seule écriture, complète, après introspection', async () => {
  const result = await service.create('t1', {
    name: 'shop', type: 'postgres', config: { host: 'db.example.com', database: 'shop' }, credentials: { user: 'u', password: 'p' },
  });
  const built = DataConnector.build.mock.results[0].value;
  expect(built.update).not.toHaveBeenCalled();
  expect(built.save).toHaveBeenCalledTimes(1);
  expect(mockRows[0]).toMatchObject({ tenantId: 't1', name: 'shop' });
  expect(mockRows[0].schemaCache.resources.orders).toBeDefined();
  expect(result.resources.orders).toHaveLength(2);
});

test('création : la politique est validée contre le schéma lu', async () => {
  await expect(service.create('t1', {
    name: 'shop', type: 'postgres', config: { host: 'db.example.com', database: 'shop' }, credentials: { user: 'u', password: 'p' },
    accessPolicy: { resources: { orders: { roles: { r: { columns: ['ghost'] } } } } },
  })).rejects.toMatchObject({ statusCode: 400 });
  expect(mockRows).toHaveLength(0);
});

test('la sortie publique ne contient jamais les identifiants', async () => {
  const result = await service.create('t1', {
    name: 'shop', type: 'postgres', config: { host: 'db.example.com', database: 'shop' }, credentials: { user: 'u', password: 'secret-pw' },
  });
  expect(JSON.stringify(result)).not.toContain('secret-pw');
  expect(result.hasCredentials).toBe(true);
});
