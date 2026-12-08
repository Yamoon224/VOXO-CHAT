jest.mock('openai', () => jest.fn().mockImplementation((options) => ({ options })));
jest.mock('../config/config', () => ({ embeddings: { embeddingModel: 'text-embedding-3-small', apiKey: 'router-key' } }));

const { createEmbeddingProvider } = require('./embeddingClient');

describe('createEmbeddingProvider', () => {
  test('uses the direct OpenAI key when present', () => {
    const provider = createEmbeddingProvider({ OPENAI_DIRECT_KEY: 'direct' });
    expect(provider).toMatchObject({ via: 'openai', model: 'text-embedding-3-small', requestModel: 'text-embedding-3-small' });
    expect(provider.client.options).toEqual({ apiKey: 'direct' });
  });

  test('falls back to OpenRouter with the router key, same model, prefixed name', () => {
    const provider = createEmbeddingProvider({});
    expect(provider).toMatchObject({ via: 'openrouter', model: 'text-embedding-3-small', requestModel: 'openai/text-embedding-3-small' });
    expect(provider.client.options).toMatchObject({ apiKey: 'router-key', baseURL: 'https://openrouter.ai/api/v1' });
  });

  test('is disabled without any usable key', () => {
    expect(createEmbeddingProvider({}, { embeddingModel: 'text-embedding-3-small' }).client).toBeNull();
    expect(createEmbeddingProvider({}, { apiKey: 'sk-your-openai-api-key-here' }).client).toBeNull();
  });
});
