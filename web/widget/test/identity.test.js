import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

function installDom() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://client.test/' });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    localStorage: dom.window.localStorage,
    Element: dom.window.Element,
    requestAnimationFrame: callback => callback()
  });
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
  dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  return dom;
}

async function widgetWith(extra) {
  installDom();
  const { ChatBotWidget } = await import('../src/widget.js');
  return new ChatBotWidget({ tenantId: 'tenant-test', apiUrl: 'https://api.test/api', ...extra });
}

test('un jeton fixe est transmis tel quel', async () => {
  const widget = await widgetWith({ identityToken: 'jwt-fixe' });
  assert.equal(await widget.resolveIdentityToken(), 'jwt-fixe');
});

test('la fonction survit à la fusion de configuration et est relue à chaque appel', async () => {
  let calls = 0;
  const widget = await widgetWith({ getIdentityToken: async () => `jwt-${++calls}` });
  assert.equal(typeof widget.config.getIdentityToken, 'function');
  assert.equal(await widget.resolveIdentityToken(), 'jwt-1');
  assert.equal(await widget.resolveIdentityToken(), 'jwt-2');
});

test('la fonction prime sur la chaîne fixe (suit la déconnexion)', async () => {
  const widget = await widgetWith({ identityToken: 'vieux', getIdentityToken: () => null });
  assert.equal(await widget.resolveIdentityToken(), undefined);
});

test('absent, vide ou fournisseur en échec : aucun jeton, jamais d’exception', async () => {
  assert.equal(await (await widgetWith({})).resolveIdentityToken(), undefined);
  assert.equal(await (await widgetWith({ getIdentityToken: () => '' })).resolveIdentityToken(), undefined);
  const failing = await widgetWith({ getIdentityToken: () => { throw new Error('session expirée'); } });
  assert.equal(await failing.resolveIdentityToken(), undefined);
});
