// Tema (VK-005): resolveTheme() de theme.js e o anti-flash theme-init.js
// seguem a mesma tabela de casos. O init é um script clássico; aqui ele roda
// num contexto isolado (node:vm) com window, document e localStorage falsos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { STORAGE_KEY, THEMES, resolveTheme } from '../../assets/js/theme.js';
import { fromRoot } from './root-paths.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(`${root}${path}`, 'utf8');
const initSource = read('assets/js/theme-init.js');
const themeSource = read('assets/js/theme.js');

const BLOCKED = Symbol('localStorage bloqueado');
const STORED = ['dark', 'light', null, '', 'DARK', 'auto', 'system', ' dark', '{"theme":"dark"}', BLOCKED];

// Roda theme-init.js e devolve o que ele aplicou no <html>.
function runInit({ stored, systemPrefersDark }) {
  const attributes = {};
  const style = {};
  const storage = {
    getItem: (key) => (key === STORAGE_KEY ? stored : null),
  };
  const window = {
    matchMedia: (query) => ({ matches: query === '(prefers-color-scheme: dark)' && systemPrefersDark }),
  };
  Object.defineProperty(window, 'localStorage', {
    get() {
      if (stored === BLOCKED) throw new Error('SecurityError');
      return storage;
    },
  });
  const document = {
    documentElement: { style, setAttribute: (name, value) => { attributes[name] = value; } },
  };
  runInNewContext(initSource, { window, document });
  return { theme: attributes['data-theme'], colorScheme: style.colorScheme };
}

test('resolveTheme: escolha salva válida vence o sistema', () => {
  assert.equal(resolveTheme({ stored: 'dark', systemPrefersDark: false }), 'dark');
  assert.equal(resolveTheme({ stored: 'light', systemPrefersDark: true }), 'light');
});

test('resolveTheme: sem escolha (ou inválida), segue o sistema', () => {
  for (const stored of [null, undefined, '', 'DARK', 'auto', 42, {}]) {
    assert.equal(resolveTheme({ stored, systemPrefersDark: true }), 'dark', String(stored));
    assert.equal(resolveTheme({ stored, systemPrefersDark: false }), 'light', String(stored));
  }
  assert.equal(resolveTheme(), 'light');
});

test('theme-init.js e resolveTheme concordam em toda a tabela de casos', () => {
  for (const stored of STORED) {
    for (const systemPrefersDark of [true, false]) {
      const expected = resolveTheme({ stored: stored === BLOCKED ? null : stored, systemPrefersDark });
      const label = `stored=${String(stored)} sistema=${systemPrefersDark ? 'dark' : 'light'}`;
      assert.ok(THEMES.includes(expected), label);
      assert.deepEqual(runInit({ stored, systemPrefersDark }), { theme: expected, colorScheme: expected }, label);
    }
  }
});

test('theme-init.js usa a mesma chave de armazenamento que theme.js', () => {
  assert.equal(STORAGE_KEY, 'velocikart-theme');
  assert.ok(initSource.includes(`getItem('${STORAGE_KEY}')`));
});

test('importar theme.js no Node não toca o DOM (a inicialização exige document)', () => {
  assert.equal(typeof globalThis.document, 'undefined');
  assert.match(themeSource, /if \(typeof document !== 'undefined'\) init\(\);/);
});

const region = (html, name) =>
  new RegExp(`<!-- @region ${name}:start -->([\\s\\S]*?)<!-- @region ${name}:end -->`).exec(html)?.[1];

test('as três páginas carregam theme-init.js síncrono na região head:theme, antes dos CSS', () => {
  for (const page of ['index.html', 'privacidade.html', '404.html']) {
    // A 404 usa caminhos a partir da raiz (VK-017): compara sem a "/" inicial.
    const html = page === '404.html' ? fromRoot(read(page)) : read(page);
    assert.equal(region(html, 'VK-005 head:theme')?.trim(), '<script src="assets/js/theme-init.js"></script>', page);
    assert.ok(html.indexOf('theme-init.js') < html.indexOf('rel="stylesheet"'), page);
  }
});

test('index.html: seletor lua/sol oculto sem JS, em grupo rotulado, com aria-pressed', () => {
  const toggle = region(read('index.html'), 'VK-005 header:theme-toggle') ?? '';
  assert.match(toggle, /<div class="theme-toggle site-header__theme" role="group" aria-label="Tema" data-theme-toggle hidden>/);
  const buttons = [...toggle.matchAll(/<button [^>]*>/g)].map((m) => m[0]);
  assert.equal(buttons.length, 2);
  assert.match(buttons[0], /type="button" data-theme-value="dark" aria-label="Modo escuro" aria-pressed="false"/);
  assert.match(buttons[1], /type="button" data-theme-value="light" aria-label="Modo claro" aria-pressed="false"/);
  assert.equal(toggle.match(/aria-hidden="true" focusable="false"/g)?.length, 2);
  assert.match(toggle, /<script type="module" src="assets\/js\/theme\.js"><\/script>/);
});
