// Fournisseur d'embeddings (recherche sémantique de la base de connaissances).
//
// Claude n'a pas de modèle d'embeddings : on utilise le même modèle `text-embedding-3-small`
// (vecteurs de 1536 dimensions, donc compatibles entre eux) par l'un des deux chemins :
//   1. OPENAI_DIRECT_KEY : API OpenAI directe ;
//   2. à défaut, OpenRouter avec OPENAI_API_KEY, (clé d'accès aux modèles d'embeddings, distincte de la clé Claude).
// Sans clé du tout, `client` est null et la recherche retombe sur les mots-clés.
const OpenAI = require('openai');
const config = require('../config/config');

function createEmbeddingProvider(env = process.env, settings = config.embeddings) {
  const model = settings?.embeddingModel || 'text-embedding-3-small';
  if (env.OPENAI_DIRECT_KEY) {
    return { client: new OpenAI({ apiKey: env.OPENAI_DIRECT_KEY }), model, requestModel: model, via: 'openai' };
  }
  const routerKey = settings?.apiKey || env.OPENAI_API_KEY;
  if (routerKey && routerKey !== 'sk-your-openai-api-key-here') {
    return {
      client: new OpenAI({ apiKey: routerKey, baseURL: 'https://openrouter.ai/api/v1' }),
      model,
      requestModel: model.includes('/') ? model : `openai/${model}`,
      via: 'openrouter',
    };
  }
  return { client: null, model, requestModel: model, via: null };
}

module.exports = { createEmbeddingProvider };
