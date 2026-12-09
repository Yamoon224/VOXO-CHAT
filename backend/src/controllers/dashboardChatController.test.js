const mockConversation = { id: 'conv-1', sessionId: 'dash-1', destroy: jest.fn() };
const mockModel = () => ({ destroy: jest.fn().mockResolvedValue(1), findAll: jest.fn() });
const mockModels = {
  Conversation: { findOne: jest.fn(), findAll: jest.fn() },
  MessageAttachment: mockModel(),
  ConversationAlert: mockModel(),
  CommercialRequest: mockModel(),
  ConversationLabelAssignment: mockModel(),
  ConversationReadReceipt: mockModel(),
  ConversationPageVisit: mockModel(),
  sequelize: {
    literal: jest.fn(value => value),
    escape: jest.fn(value => `'${value}'`),
    transaction: jest.fn(async callback => callback('trx')),
  },
};
jest.mock('../models', () => mockModels);
jest.mock('../services/storageService', () => ({ remove: jest.fn().mockResolvedValue(2) }));

const storageService = require('../services/storageService');
const { removeSession } = require('./dashboardChatController');

const call = async () => {
  const req = { tenant: { id: 'tenant-1' }, user: { id: 'user-1' }, params: { sessionId: 'dash-1' } };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  await removeSession(req, res, next);
  return { res, next };
};

beforeEach(() => {
  jest.clearAllMocks();
  mockModels.Conversation.findOne.mockResolvedValue(mockConversation);
  mockModels.MessageAttachment.findAll.mockResolvedValue([{ storageKey: 'tenant-1/a.png' }, { storageKey: 'tenant-1/b.pdf' }]);
});

describe('removeSession', () => {
  test('supprime la conversation, ses tables liées et ses fichiers', async () => {
    const { res, next } = await call();
    expect(next).not.toHaveBeenCalled();
    for (const name of ['ConversationAlert', 'CommercialRequest', 'ConversationLabelAssignment', 'ConversationReadReceipt', 'ConversationPageVisit', 'MessageAttachment']) {
      expect(mockModels[name].destroy).toHaveBeenCalledWith({ where: { conversationId: 'conv-1' }, transaction: 'trx' });
    }
    expect(mockConversation.destroy).toHaveBeenCalledWith({ transaction: 'trx' });
    expect(storageService.remove).toHaveBeenCalledWith(['tenant-1/a.png', 'tenant-1/b.pdf'], 'tenant-1');
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  test('ne retrouve que les conversations du tenant et de l’utilisateur connecté', async () => {
    await call();
    const where = mockModels.Conversation.findOne.mock.calls[0][0].where;
    expect(where.tenantId).toBe('tenant-1');
    expect(where.sessionId).toBe('dash-1');
    expect(mockModels.sequelize.escape).toHaveBeenCalledWith('dashboard:user-1');
  });

  test('répond 404 pour une conversation inconnue ou d’un autre utilisateur, sans rien supprimer', async () => {
    mockModels.Conversation.findOne.mockResolvedValue(null);
    const { next } = await call();
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));
    expect(mockConversation.destroy).not.toHaveBeenCalled();
    expect(storageService.remove).not.toHaveBeenCalled();
  });
});
