// Contrato dos tokens: valores iguais ao DESIGN_SYSTEM.md §3, nenhuma cor fora
// de variables.css e componentes só com seletores de classe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseTokenFile, resolveScope, themesFromCss, THEMES } from '../../scripts/contrast-check.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const VARIABLES_PATH = 'assets/css/variables.css';
const variablesCss = read(VARIABLES_PATH);

function listFiles(dir, extension) {
  return readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(extension))
    .map((entry) => relative(root, join(entry.parentPath, entry.name)));
}

// Linhas "| `--token` | #DARK | #LIGHT |" da seção 3 do Design System.
function parseDesignSystemTable(markdown) {
  const section = /^## 3\.[^\n]*\n([\s\S]*?)(?=^## )/m.exec(markdown)?.[1] ?? '';
  const rows = {};
  for (const [, token, dark, light] of section.matchAll(
    /^\|\s*`(--[\w-]+)`\s*\|\s*(#[0-9a-f]{6})\s*\|\s*(#[0-9a-f]{6})\s*\|/gim,
  )) {
    rows[token] = { dark: dark.toUpperCase(), light: light.toUpperCase() };
  }
  return rows;
}

test('a primeira linha de variables.css declara a ordem das camadas', () => {
  assert.equal(variablesCss.split('\n')[0], '@layer reset, tokens, base, layout, components;');
});

test('os valores de variables.css são os da tabela §3 do DESIGN_SYSTEM.md', () => {
  const table = parseDesignSystemTable(read('DESIGN_SYSTEM.md'));
  assert.ok(Object.keys(table).length >= 11, 'tabela §3 não encontrada ou incompleta');
  const themes = themesFromCss(variablesCss);
  for (const [token, expected] of Object.entries(table)) {
    for (const theme of THEMES) {
      assert.equal(themes[theme][token]?.toUpperCase(), expected[theme], `${token} no tema ${theme}`);
    }
  }
});

test('as cores da marca são as do DESIGN_SYSTEM.md §2', () => {
  const { root: brand } = parseTokenFile(variablesCss);
  assert.equal(brand['--color-brand-yellow'], '#FDAB01');
  assert.equal(brand['--color-brand-black'], '#000000');
  assert.equal(brand['--color-brand-white'], '#FFFFFF');
});

test('os dois temas definem os mesmos tokens e declaram color-scheme', () => {
  const { themes } = parseTokenFile(variablesCss);
  assert.deepEqual(Object.keys(themes.dark).sort(), Object.keys(themes.light).sort());
  for (const theme of THEMES) assert.equal(themes[theme]['color-scheme'], theme);
});

test('o fallback por prefers-color-scheme repete exatamente cada tema', () => {
  const { root: base, themes, fallback } = parseTokenFile(variablesCss);
  for (const theme of THEMES) {
    assert.ok(fallback[theme], `fallback ${theme} ausente`);
    assert.deepEqual(resolveScope({ ...base, ...fallback[theme] }), resolveScope({ ...base, ...themes[theme] }), theme);
  }
});

const COLOR_LITERAL = /(?<![\w&])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/gi;

function findColorLiterals(text) {
  return [...text.matchAll(COLOR_LITERAL)].map((m) => m[0]);
}

test('o detector de cores pega HEX e rgb(), mas não âncoras nem entidades', () => {
  assert.deepEqual(findColorLiterals('a{color:#FFF;b:#fdab01;c:rgb(0 0 0)}'), ['#FFF', '#fdab01', 'rgb(']);
  assert.deepEqual(findColorLiterals('<a href="#baterias">x</a> <a href="#empresas"> &#123; #conteudo'), []);
});

test('nenhum HEX nem rgb() fora de variables.css (CSS, JS e HTML)', () => {
  const files = [
    ...listFiles('assets/css', '.css').filter((file) => file !== VARIABLES_PATH),
    ...listFiles('assets/js', '.js'),
    ...readdirSync(root).filter((name) => name.endsWith('.html')),
  ];
  assert.ok(files.length > 3);
  const offenders = files
    .map((file) => [file, findColorLiterals(read(file))])
    .filter(([, found]) => found.length);
  assert.deepEqual(offenders, []);
});

test('nenhum CSS usa @import (todos entram por <link>)', () => {
  const offenders = listFiles('assets/css', '.css').filter((file) => /@import\b/.test(read(file)));
  assert.deepEqual(offenders, []);
});

// Lista os seletores de regras de estilo, ignorando at-rules e quadros de @keyframes.
function listSelectors(css) {
  const selectors = [];
  const stack = [];
  let buffer = '';
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (char === '{') {
      const prelude = buffer.trim();
      if (prelude.startsWith('@')) stack.push(/^@(-\w+-)?keyframes\b/.test(prelude) ? 'keyframes' : 'at-rule');
      else if (stack.at(-1) === 'keyframes') stack.push('frame');
      else {
        selectors.push(...prelude.split(',').map((s) => s.trim()));
        stack.push('rule');
      }
      buffer = '';
    } else if (char === '}') {
      stack.pop();
      buffer = '';
    } else if (char === ';') {
      buffer = '';
    } else {
      buffer += char;
    }
  }
  return selectors;
}

test('listSelectors separa seletores e ignora @media e @keyframes', () => {
  const css = '@layer c { .a, .b:hover { x: 1 } @media (x) { .c { y: 2 } } @keyframes k { to { z: 3 } } }';
  assert.deepEqual(listSelectors(css), ['.a', '.b:hover', '.c']);
  assert.deepEqual(listSelectors('[data-theme="light"] .a {} body {}'), ['[data-theme="light"] .a', 'body']);
});

test('components/*.css só usa seletores que começam por classe', () => {
  const offenders = listFiles('assets/css/components', '.css').flatMap((file) =>
    listSelectors(read(file))
      .filter((selector) => !/^(\.[a-z][\w-]*|&)/.test(selector))
      .map((selector) => `${file}: ${selector}`),
  );
  assert.deepEqual(offenders, []);
});
