const jwt = require('jsonwebtoken');

const SECRET = 'a'.repeat(64);
jest.mock('../models', () => ({ TenantIdentityKey: { findByPk: jest.fn(async () => ({ secretEncrypted: 'enc' })) } }));
jest.mock('../utils/cryptoUtils', () => ({ decrypt: () => 'a'.repeat(64), encrypt: v => v }));
const identity = require('./identityService');

const sign = (payload, opts = {}, secret = SECRET) => jwt.sign(payload, secret, { algorithm: 'HS256', expiresIn: '5m', ...opts });

describe('identityService.verifyToken', () => {
  test('sans jeton : anonymous', async () => {
    expect(await identity.verifyToken('t', undefined)).toMatchObject({ role: 'anonymous', verified: false });
  });
  test('jeton valide : rôle, sub et claims filtrés', async () => {
    const result = await identity.verifyToken('t', sign({ sub: 'u1', role: 'customer', claims: { accountId: 'A1', nested: { x: 1 } } }));
    expect(result).toEqual({ role: 'customer', sub: 'u1', claims: { accountId: 'A1' }, verified: true });
  });
  test.each([
    ['mauvaise signature', () => sign({ sub: 'u', role: 'admin' }, {}, 'b'.repeat(64))],
    ['expiré', () => sign({ sub: 'u', role: 'admin' }, { expiresIn: -10 })],
    ['alg none', () => `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from('{"sub":"u","role":"admin"}').toString('base64url')}.`],
    ['rôle anonymous réclamé', () => sign({ sub: 'u', role: 'anonymous' })],
    ['rôle mal formé', () => sign({ sub: 'u', role: 'Admin!' })],
    ['sans sub', () => sign({ role: 'admin' })],
  ])('rejette : %s', async (_, make) => {
    await expect(identity.verifyToken('t', make())).rejects.toMatchObject({ statusCode: 401 });
  });
  test('persistance : jamais de jeton, relecture saine', () => {
    const pinned = identity.toPinned({ role: 'customer', sub: 'u1', claims: {}, verified: true });
    expect(identity.toPinned(identity.ANONYMOUS)).toBeNull();
    expect(identity.fromPinned(pinned)).toMatchObject({ role: 'customer', sub: 'u1' });
    expect(identity.fromPinned({ role: 'ADMIN' })).toMatchObject({ role: 'anonymous' });
  });
});
