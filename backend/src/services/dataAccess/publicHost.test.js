const { resolvePublicAddress } = require('./publicHost');

const original = { allow: process.env.DATA_CONNECTOR_ALLOW_PRIVATE_HOSTS, env: process.env.NODE_ENV };
afterEach(() => {
  process.env.DATA_CONNECTOR_ALLOW_PRIVATE_HOSTS = original.allow;
  process.env.NODE_ENV = original.env;
  if (original.allow === undefined) delete process.env.DATA_CONNECTOR_ALLOW_PRIVATE_HOSTS;
});

test('hôtes privés refusés par défaut', async () => {
  delete process.env.DATA_CONNECTOR_ALLOW_PRIVATE_HOSTS;
  for (const host of ['localhost', '127.0.0.1', '10.0.0.5', '192.168.1.10', '169.254.169.254']) {
    await expect(resolvePublicAddress(host)).rejects.toMatchObject({ statusCode: 400 });
  }
});

test('l’option autorise les hôtes privés hors production', async () => {
  process.env.DATA_CONNECTOR_ALLOW_PRIVATE_HOSTS = 'true';
  process.env.NODE_ENV = 'development';
  await expect(resolvePublicAddress('127.0.0.1')).resolves.toBe('127.0.0.1');
});

test('l’option est ignorée en production', async () => {
  process.env.DATA_CONNECTOR_ALLOW_PRIVATE_HOSTS = 'true';
  process.env.NODE_ENV = 'production';
  await expect(resolvePublicAddress('127.0.0.1')).rejects.toMatchObject({ statusCode: 400 });
});
