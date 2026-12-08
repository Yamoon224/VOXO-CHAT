// Le rôle est figé au début de la conversation ; toute autre personne (ou
// l'absence de jeton) ouvre une NOUVELLE conversation. Le client ne peut pas
// imposer `verifiedIdentity` via metadata.
jest.mock('../models', () => ({ Conversation: { findOne: jest.fn(), create: jest.fn(async data => ({ ...data, id: 'new' })) }, User: {}, sequelize: {} }));
jest.mock('./identityService', () => ({
  ...jest.requireActual('./identityService'),
  verifyToken: jest.fn(),
}));
jest.mock('./claudeService', () => ({}));
jest.mock('./quotaService', () => ({}));
jest.mock('./attachmentContextService', () => ({}));
jest.mock('./widgetAttachmentService', () => ({}));
jest.mock('./commercialRequestService', () => ({}));
jest.mock('./conversationHandoffService', () => ({}));
jest.mock('./conversationEventService', () => ({}));
jest.mock('./conversationAttentionService', () => ({}));
jest.mock('./conversationAiHistoryService', () => ({}));
jest.mock('./tenantFeatureFlags', () => ({}));

const { Conversation } = require('../models');
const identityService = require('./identityService');
const { findOrCreateConversation } = require('./chatMessageService');

const tenant = { id: 't1' };
const customer = { role: 'customer', sub: 'u1', claims: {}, verified: true };
const anonymous = { ...identityService.ANONYMOUS };
const stored = (verifiedIdentity, status = 'active') => ({ id: 'old', status, metadata: { verifiedIdentity } });

beforeEach(() => jest.clearAllMocks());

test('même personne : on garde la conversation et le rôle figé au départ', async () => {
  identityService.verifyToken.mockResolvedValue({ ...customer, role: 'admin' }); // le jeton « monte » en rôle
  Conversation.findOne.mockResolvedValue(stored({ role: 'customer', sub: 'u1', claims: {} }));
  const result = await findOrCreateConversation(tenant, { sessionId: 's1', identityToken: 'jwt' }, {});
  expect(result.conversation.id).toBe('old');
  expect(result.identity).toMatchObject({ role: 'customer', sub: 'u1' });
  expect(Conversation.create).not.toHaveBeenCalled();
});

test('autre personne : nouvelle conversation, nouvelle session', async () => {
  identityService.verifyToken.mockResolvedValue({ ...customer, sub: 'u2' });
  Conversation.findOne.mockResolvedValue(stored({ role: 'customer', sub: 'u1', claims: {} }));
  const result = await findOrCreateConversation(tenant, { sessionId: 's1', identityToken: 'jwt' }, {});
  expect(Conversation.create).toHaveBeenCalledTimes(1);
  expect(result.sessionId).not.toBe('s1');
  expect(result.identity).toMatchObject({ role: 'customer', sub: 'u2' });
});

test('déconnexion (plus de jeton) : on ne réutilise pas la conversation authentifiée', async () => {
  identityService.verifyToken.mockResolvedValue(anonymous);
  Conversation.findOne.mockResolvedValue(stored({ role: 'customer', sub: 'u1', claims: {} }));
  const result = await findOrCreateConversation(tenant, { sessionId: 's1' }, {});
  expect(Conversation.create).toHaveBeenCalledTimes(1);
  expect(result.identity.role).toBe('anonymous');
});

test('connexion en cours de chat : la conversation anonyme est remplacée', async () => {
  identityService.verifyToken.mockResolvedValue(customer);
  Conversation.findOne.mockResolvedValue(stored(null));
  const result = await findOrCreateConversation(tenant, { sessionId: 's1', identityToken: 'jwt' }, {});
  expect(Conversation.create).toHaveBeenCalledTimes(1);
  expect(result.identity.role).toBe('customer');
});

test('anonyme qui reste anonyme : conversation conservée', async () => {
  identityService.verifyToken.mockResolvedValue(anonymous);
  Conversation.findOne.mockResolvedValue(stored(null));
  const result = await findOrCreateConversation(tenant, { sessionId: 's1' }, {});
  expect(result.conversation.id).toBe('old');
  expect(Conversation.create).not.toHaveBeenCalled();
});

test('metadata client : verifiedIdentity falsifié écrasé à la création', async () => {
  identityService.verifyToken.mockResolvedValue(anonymous);
  Conversation.findOne.mockResolvedValue(null);
  const result = await findOrCreateConversation(tenant, { metadata: { verifiedIdentity: { role: 'admin', sub: 'x' } } }, {});
  expect(Conversation.create.mock.calls[0][0].metadata.verifiedIdentity).toBeNull();
  expect(result.identity.role).toBe('anonymous');
});

test('jeton invalide : l\'erreur 401 remonte, aucune conversation créée', async () => {
  identityService.verifyToken.mockRejectedValue(Object.assign(new Error('x'), { statusCode: 401 }));
  await expect(findOrCreateConversation(tenant, { sessionId: 's1', identityToken: 'bad' }, {})).rejects.toMatchObject({ statusCode: 401 });
  expect(Conversation.create).not.toHaveBeenCalled();
});
