// Garde SSRF pour les hôtes non-HTTP (Postgres) : résout le nom, refuse les IP
// privées et renvoie l'IP à utiliser pour la connexion (anti DNS-rebinding).
const dns = require('dns').promises;
const net = require('net');
const { AppError } = require('../../middleware/errorMiddleware');
const { isPrivateIp } = require('../clientContextService');

async function resolvePublicAddress(host) {
  const forbidden = () => new AppError('Cet hôte est interne ou introuvable, ce qui est interdit.', 400, { code: 'DATA_CONNECTOR_HOST_FORBIDDEN' });
  if (!host || host === 'localhost') throw forbidden();
  let addresses;
  try {
    addresses = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  } catch { throw forbidden(); }
  if (!addresses.length || addresses.some(item => isPrivateIp(item.address))) throw forbidden();
  return addresses[0].address;
}

module.exports = { resolvePublicAddress };
