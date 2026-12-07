// Identité vérifiée du visiteur. Le rôle n'est JAMAIS pris dans le corps de la
// requête (falsifiable depuis le navigateur) : il vient d'un jeton HS256 signé
// par le backend du client avec le secret du tenant. Sans jeton valide, le
// visiteur est `anonymous`. Le rôle est figé au début de la conversation.
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { TenantIdentityKey } = require('../models');
const cryptoUtils = require('../utils/cryptoUtils');
const { AppError } = require('../middleware/errorMiddleware');

const ROLE_PATTERN = /^[a-z][a-z0-9_-]{0,31}$/;
const ANONYMOUS = Object.freeze({ role: 'anonymous', sub: null, claims: {}, verified: false });
const MAX_CLAIMS = 10;

function sanitizeClaims(raw) {
  const claims = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return claims;
  for (const [key, value] of Object.entries(raw).slice(0, MAX_CLAIMS)) {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]{0,31}$/.test(key)) continue;
    if (typeof value === 'string' && value.length <= 200) claims[key] = value;
    else if (typeof value === 'number' && Number.isFinite(value)) claims[key] = value;
  }
  return claims;
}

async function getSecret(tenantId) {
  const row = await TenantIdentityKey.findByPk(tenantId);
  return row ? cryptoUtils.decrypt(row.secretEncrypted) : null;
}

/** Génère (ou fait tourner) le secret. Retourné en clair une seule fois. */
async function rotateSecret(tenantId) {
  const secret = crypto.randomBytes(32).toString('hex');
  const secretEncrypted = cryptoUtils.encrypt(secret);
  const existing = await TenantIdentityKey.findByPk(tenantId);
  if (existing) await existing.update({ secretEncrypted });
  else await TenantIdentityKey.create({ tenantId, secretEncrypted });
  return secret;
}

async function hasSecret(tenantId) {
  return Boolean(await TenantIdentityKey.findByPk(tenantId, { attributes: ['tenantId'] }));
}

/**
 * Vérifie un jeton. Absent → anonymous. Présent mais invalide → 401 explicite
 * (on ne dégrade pas silencieusement : le site client doit voir l'erreur).
 */
async function verifyToken(tenantId, token) {
  if (!token) return { ...ANONYMOUS };
  const secret = await getSecret(tenantId);
  const invalid = () => new AppError("Jeton d'identité invalide ou expiré", 401, { code: 'IDENTITY_TOKEN_INVALID' });
  if (!secret) throw invalid();
  let payload;
  try {
    payload = jwt.verify(String(token), secret, { algorithms: ['HS256'], maxAge: '24h' });
  } catch {
    throw invalid();
  }
  if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 200) throw invalid();
  if (typeof payload.role !== 'string' || !ROLE_PATTERN.test(payload.role) || payload.role === ANONYMOUS.role) throw invalid();
  return { role: payload.role, sub: payload.sub, claims: sanitizeClaims(payload.claims), verified: true };
}

/** Forme persistée dans conversation.metadata.verifiedIdentity (sans le jeton). */
function toPinned(identity) {
  return identity.verified ? { role: identity.role, sub: identity.sub, claims: identity.claims } : null;
}

function fromPinned(pinned) {
  if (!pinned || typeof pinned.role !== 'string' || !ROLE_PATTERN.test(pinned.role)) return { ...ANONYMOUS };
  return { role: pinned.role, sub: pinned.sub || null, claims: sanitizeClaims(pinned.claims), verified: true };
}

module.exports = { ANONYMOUS, ROLE_PATTERN, verifyToken, rotateSecret, hasSecret, toPinned, fromPinned, sanitizeClaims };
