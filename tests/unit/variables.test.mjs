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

// Linhas "| `--token` | dark | light |" da seção `## <número>.` do Design System.
// As células são lidas como texto (HEX, `transparent`, `rgb(0 0 0 / 0.55)`,
// `255, 255, 255`…); só a linha de cabeçalho e a separadora ficam de fora.
function parseDesignSystemTable(markdown, sectionNumber) {
  const escaped = sectionNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const heading = new RegExp(`^## ${escaped}\\.[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm');
  const section = heading.exec(markdown)?.[1] ?? '';
  const rows = {};
  for (const line of section.split('\n')) {
    if (!line.trimStart().startsWith('|')) continue;
    const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
    const token = /^`(--[\w-]+)`$/.exec(cells[0] ?? '')?.[1];
    if (!token) continue;
    assert.equal(cells.length, 3, `linha da tabela §${sectionNumber} com colunas a mais ou a menos: ${line}`);
    assert.ok(!(token in rows), `${token} repetido na tabela §${sectionNumber}`);
    rows[token] = { dark: cells[1], light: cells[2] };
  }
  return rows;
}

// HEX em maiúsculas; o resto com espaços normalizados ("rgb(0 0 0 / 0.55)", "255, 255, 255").
const normalizeValue = (value) => {
  const text = String(value ?? '').trim().replace(/\s+/g, ' ');
  return /^#[0-9a-f]+$/i.test(text) ? text.toUpperCase() : text;
};

const designSystem = read('DESIGN_SYSTEM.md');

function assertTableMatchesCss(table, label) {
  const themes = themesFromCss(variablesCss);
  for (const [token, expected] of Object.entries(table)) {
    for (const theme of THEMES) {
      assert.equal(normalizeValue(themes[theme][token]), normalizeValue(expected[theme]), `${label}: ${token} no tema ${theme}`);
    }
  }
}

test('a primeira linha de variables.css declara a ordem das camadas', () => {
  assert.equal(variablesCss.split('\n')[0], '@layer reset, tokens, base, layout, components;');
});

test('os valores de variables.css são os da tabela §3 do DESIGN_SYSTEM.md', () => {
  const table = parseDesignSystemTable(designSystem, '3');
  assert.ok(Object.keys(table).length >= 11, 'tabela §3 não encontrada ou incompleta');
  for (const [token, { dark, light }] of Object.entries(table)) {
    for (const value of [dark, light]) assert.match(value, /^#[0-9a-f]{6}$/i, `§3 só tem HEX: ${token}`);
  }
  assertTableMatchesCss(table, '§3');
});

test('os valores de variables.css são os da tabela §3b (tokens complementares)', () => {
  const table = parseDesignSystemTable(designSystem, '3b');
  for (const token of [
    '--color-accent-mark',
    '--color-highlight-mark',
    '--color-primary-action-hover-bg',
    '--color-primary-action-hover-fg',
    '--color-primary-action-border',
    '--color-scrim',
    '--flag-rgb',
    '--flag-alpha',
    '--color-footer-bg',
    '--color-footer-text',
    '--color-footer-text-secondary',
    '--color-footer-link',
    '--color-flagstrip-fill',
    '--color-flagstrip-check',
  ]) {
    assert.ok(token in table, `${token} ausente da tabela §3b`);
  }
  assertTableMatchesCss(table, '§3b');
});

test('todo token de cor de variables.css está documentado no §3 ou no §3b', () => {
  const documented = { ...parseDesignSystemTable(designSystem, '3'), ...parseDesignSystemTable(designSystem, '3b') };
  const { dark } = themesFromCss(variablesCss);
  const missing = Object.keys(dark)
    .filter((token) => /^--(?:color|flag)-/.test(token) && !token.startsWith('--color-brand-'))
    .filter((token) => !(token in documented));
  assert.deepEqual(missing, []);
});

test('parseDesignSystemTable lê células não-HEX e separa §3 de §3b', () => {
  const markdown = [
    '## 3. Tokens',
    '| Token | Dark | Light |',
    '|---|---|---|',
    '| `--a` | #fdab01 | #000000 |',
    '',
    '## 3b. Extras',
    '| Token | Dark | Light |',
    '|---|---|---|',
    '| `--b` | transparent | rgb(0 0 0 / 0.55) |',
    '| `--c` |  255, 255, 255  | 0, 0, 0 |',
    '',
    '## 4. Outra',
    '| `--d` | #FFFFFF | #FFFFFF |',
  ].join('\n');
  assert.deepEqual(parseDesignSystemTable(markdown, '3'), { '--a': { dark: '#fdab01', light: '#000000' } });
  assert.deepEqual(parseDesignSystemTable(markdown, '3b'), {
    '--b': { dark: 'transparent', light: 'rgb(0 0 0 / 0.55)' },
    '--c': { dark: '255, 255, 255', light: '0, 0, 0' },
  });
  assert.equal(normalizeValue('#fdab01'), '#FDAB01');
  assert.equal(normalizeValue(' rgb(0  0 0 / 0.55) '), 'rgb(0 0 0 / 0.55)');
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

// Âncoras e referências a IDs parecem HEX ("#add", "#cafe"): saem antes da busca.
const ID_REFERENCES = /\s(?:href="#[^"]*"|href='#[^']*'|(?:id|aria-controls)=(?:"[^"]*"|'[^']*'))/gi;

function findColorLiterals(text) {
  return [...text.replace(ID_REFERENCES, ' ').matchAll(COLOR_LITERAL)].map((m) => m[0]);
}

test('o detector de cores pega HEX e rgb(), mas não âncoras nem entidades', () => {
  assert.deepEqual(findColorLiterals('a{color:#FFF;b:#fdab01;c:rgb(0 0 0)}'), ['#FFF', '#fdab01', 'rgb(']);
  assert.deepEqual(findColorLiterals('<a href="#baterias">x</a> <a href="#empresas"> &#123; #conteudo'), []);
});

test('o detector de cores ignora href="#…", id="…" e aria-controls com nome que parece HEX', () => {
  const html = '<a href="#add">x</a> <a href="#cafe">y</a> <div id="cafe"></div> <button aria-controls="add">z</button>';
  assert.deepEqual(findColorLiterals(html), []);
  assert.deepEqual(findColorLiterals("<a href='#cafe'>x</a> <div id='add'></div>"), []);
  // Fora desses atributos, continua sendo cor.
  assert.deepEqual(findColorLiterals('<p style="color:#cafe">x</p> .a{color:#add}'), ['#cafe', '#add']);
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

test('só variables.css lê os tokens da marca (--color-brand-*)', () => {
  const offenders = listFiles('assets/css', '.css')
    .filter((file) => file !== VARIABLES_PATH)
    .filter((file) => /--color-brand-/.test(stripComments(read(file))));
  assert.deepEqual(offenders, []);
});

test('nenhum CSS usa @import (todos entram por <link>)', () => {
  const offenders = listFiles('assets/css', '.css').filter((file) => /@import\b/.test(read(file)));
  assert.deepEqual(offenders, []);
});

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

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

// Cores nomeadas mais comuns. currentColor e transparent são permitidas.
const NAMED_COLORS = [
  'black', 'white', 'red', 'green', 'blue', 'yellow', 'orange', 'purple', 'pink', 'gray', 'grey',
  'silver', 'gold', 'navy', 'maroon', 'lime', 'aqua', 'cyan', 'magenta', 'fuchsia', 'teal', 'olive', 'brown',
];
const NAMED_COLOR = new RegExp(`(?<![\\w-])(?:${NAMED_COLORS.join('|')})(?![\\w-])`, 'gi');
// Propriedades que aceitam cor, mais qualquer custom property.
const COLOR_PROPERTY = /^(?:--|.*(?:color|background|border|outline|fill|stroke|shadow|caret|accent|column-rule|text-decoration|text-emphasis))/i;

// Pares "propriedade: valor" das declarações (sem comentários nem strings).
function listDeclarations(css) {
  const clean = stripComments(css).replace(/"[^"]*"|'[^']*'/g, '""');
  return [...clean.matchAll(/(?:^|[{;])\s*(--[\w-]+|[a-z-]+)\s*:\s*([^;{}]+)/gi)].map((m) => [m[1], m[2].trim()]);
}

function findNamedColors(css) {
  return listDeclarations(css)
    .filter(([property]) => COLOR_PROPERTY.test(property))
    .flatMap(([property, value]) => [...value.matchAll(NAMED_COLOR)].map((m) => `${property}: ${m[0]}`));
}

test('findNamedColors pega cor nomeada em propriedade de cor e ignora tokens, currentColor e transparent', () => {
  const css = `@layer components { .a:hover { color: White; border: 1px solid red; --x: black; }
    .b { background: var(--color-brand-black); fill: currentColor; outline-color: transparent; }
    .c { font-family: "Black Ops"; grid-area: brand; } }`;
  assert.deepEqual(findNamedColors(css), ['color: White', 'border: red', '--x: black']);
});

test('components/*.css não usa cores nomeadas (red, white, black…)', () => {
  const offenders = listFiles('assets/css/components', '.css').flatMap((file) =>
    findNamedColors(read(file)).map((found) => `${file}: ${found}`),
  );
  assert.deepEqual(offenders, []);
});

// Blocos do nível mais externo de um CSS: o prelúdio de cada um ("@layer components", ".a"…).
function topLevelPreludes(css) {
  const preludes = [];
  let depth = 0;
  let buffer = '';
  for (const char of stripComments(css)) {
    if (char === '{') {
      if (depth === 0) preludes.push(buffer.trim());
      depth += 1;
      buffer = '';
    } else if (char === '}') {
      depth -= 1;
      buffer = '';
    } else if (char === ';' && depth === 0) {
      preludes.push(buffer.trim());
      buffer = '';
    } else {
      buffer += char;
    }
  }
  if (buffer.trim()) preludes.push(buffer.trim());
  return preludes;
}

test('topLevelPreludes acusa regra, @media e @layer fora de @layer components', () => {
  assert.deepEqual(topLevelPreludes('/* x */ @layer components { .a { b: 1 } @media (x) { .c {} } }'), ['@layer components']);
  assert.deepEqual(topLevelPreludes('.a { b: 1 } @media (x) { .c {} } @layer base { } @layer components;'), [
    '.a',
    '@media (x)',
    '@layer base',
    '@layer components',
  ]);
});

test('toda regra de components/*.css fica dentro de @layer components', () => {
  const offenders = listFiles('assets/css/components', '.css').flatMap((file) =>
    topLevelPreludes(read(file))
      .filter((prelude) => prelude !== '@layer components')
      .map((prelude) => `${file}: ${prelude}`),
  );
  assert.deepEqual(offenders, []);
});
