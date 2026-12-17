import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8');

// La minification renomme les propriétés listées dans vite.config.js, mais pas les
// chaînes passées à `t('...')` : une clé de traduction listée s'afficherait brute.
test('aucune clé de traduction n’est renommée par la minification', () => {
  const pattern = read('../vite.config.js').match(/regex: \/(\^\(.*\)\$)\//)[1];
  const mangled = new RegExp(pattern);
  const keys = [...read('../src/i18n.js').matchAll(/(?<=[{,]\s*)([A-Za-z_]\w*)(?=\s*:)/g)].map((match) => match[1]);

  assert.ok(keys.includes('powered'));
  assert.deepEqual(keys.filter((key) => mangled.test(key)), []);
});
