// Garde SSRF pour les hôtes non-HTTP (Postgres, MySQL, MongoDB) : résout le nom,
// refuse les IP privées et renvoie l'IP à utiliser pour la connexion (anti DNS-rebinding).
//
// Test local uniquement : DATA_CONNECTOR_ALLOW_PRIVATE_HOSTS=true autorise les hôtes
// privés (base locale, conteneur). Ignoré dès que NODE_ENV=production.
const dns = require('dns').promises;
const net = require('net');
const { AppError } = require('../../middleware/errorMiddleware');
const { isPrivateIp } = require('../clientContextService');

function privateHostsAllowed() {
  return process.env.DATA_CONNECTOR_ALLOW_PRIVATE_HOSTS === 'true' && process.env.NODE_ENV !== 'production';
}

async function resolvePublicAddress(host) {
  const forbidden = () => new AppError('Cet hôte est interne ou introuvable, ce qui est interdit.', 400, { code: 'DATA_CONNECTOR_HOST_FORBIDDEN' });
  const allowPrivate = privateHostsAllowed();
  if (!host || (host === 'localhost' && !allowPrivate)) throw forbidden();
  let addresses;
  try {
    addresses = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  } catch { throw forbidden(); }
  if (!addresses.length || (!allowPrivate && addresses.some(item => isPrivateIp(item.address)))) throw forbidden();
  return addresses[0].address;
}

module.exports = { resolvePublicAddress, privateHostsAllowed };
