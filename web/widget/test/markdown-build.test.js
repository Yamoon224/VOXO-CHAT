import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { JSDOM } from 'jsdom';
import config from '../vite.config.js';

// La minification peut supprimer du code que les tests sur les sources voient fonctionner :
// ce test rend du Markdown avec le moteur minifié comme dans le widget livré.
test('la mise en forme survit à la minification', async () => {
  const { minify, terserOptions } = config.build;
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      minify,
      terserOptions,
      lib: { entry: fileURLToPath(new URL('../src/markdown.js', import.meta.url)), formats: ['iife'], name: 'Markdown', fileName: () => 'markdown.js' },
    },
  });
  const [{ output }] = [result].flat();
  const { window } = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  // Format du widget livré : le script se termine par `({})`, l'objet qui reçoit les exports.
  window.eval(output[0].code.trim().replace(/\(\{\}\);?$/, '(window.markdown={})'));
  globalThis.document = window.document;
  const { renderMarkdown } = window.markdown;
  const container = window.document.createElement('div');
  container.appendChild(renderMarkdown(
    '1. Cliquez sur **Recharger 🚀** puis *validez* le `montant` ([aide](https://example.com))',
  ));

  assert.equal(container.querySelector('li strong')?.textContent, 'Recharger 🚀');
  assert.equal(container.querySelector('em')?.textContent, 'validez');
  assert.equal(container.querySelector('code')?.textContent, 'montant');
  assert.equal(container.querySelector('a')?.getAttribute('href'), 'https://example.com');
  window.close();
});
