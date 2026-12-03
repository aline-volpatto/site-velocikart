// Esqueleto das páginas (VK-004): regiões dos PRs paralelos, h1, IDs, links locais
// e noindex. Lê os HTML como texto, sem navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromRoot } from './root-paths.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');

const HEAD_REGIONS = [
  'VK-004 head:core',
  'VK-017 head:csp',
  'VK-005 head:theme',
  'VK-004 head:styles',
  'VK-015 head:seo',
];

const PAGES = {
  'index.html': [
    ...HEAD_REGIONS,
    'VK-006 header:brand-nav',
    'VK-005 header:theme-toggle',
    'VK-008 hero',
    'VK-009 track',
    'VK-010 heats',
    'VK-011 snack',
    'VK-012 quote',
    'VK-013 reviews',
    'VK-007 footer',
  ],
  // VK-014: header e footer replicados do index.html (TECHNICAL_SPEC §13.3).
  'privacidade.html': [...HEAD_REGIONS, 'VK-006 header:brand-nav', 'VK-005 header:theme-toggle', 'VK-014 body', 'VK-007 footer'],
  '404.html': [...HEAD_REGIONS, 'VK-006 header:brand-nav', 'VK-005 header:theme-toggle', 'VK-014 body', 'VK-007 footer'],
};

const SECTION_IDS = ['inicio', 'pista', 'baterias', 'lanchonete', 'empresas', 'avaliacoes'];

// [{ name: 'VK-004 head:core', edge: 'start', index }, ...]
function readMarkers(html) {
  return [...html.matchAll(/<!-- @region (VK-\d{3} [\w:-]+):(start|end) -->/g)].map((m) => ({
    name: m[1],
    edge: m[2],
    index: m.index,
    end: m.index + m[0].length,
  }));
}

function localReferences(html) {
  return [...html.matchAll(/\s(?:href|src)="([^"]*)"/g)]
    .map((m) => m[1])
    .filter((url) => !/^(?:#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(url));
}

const pathOf = (url) => url.split(/[?#]/)[0];

for (const [page, expected] of Object.entries(PAGES)) {
  // A 404 usa caminhos a partir da raiz (VK-017); aqui ela é comparada sem a "/"
  // inicial. tests/unit/hardening.test.mjs garante que nenhum caminho dela é relativo.
  const html = page === '404.html' ? fromRoot(read(page)) : read(page);

  test(`${page}: regiões únicas, pareadas e na ordem`, () => {
    const markers = readMarkers(html);
    const pairs = [];
    for (let i = 0; i < markers.length; i += 2) {
      const [start, end] = [markers[i], markers[i + 1]];
      assert.equal(start?.edge, 'start', `esperado início de região na posição ${i}`);
      assert.equal(end?.name, start.name, `região ${start.name} sem fim logo depois`);
      assert.equal(end.edge, 'end');
      pairs.push(start.name);
    }
    assert.deepEqual(pairs, expected);
  });

  test(`${page}: uma linha em branco entre regiões vizinhas`, () => {
    const markers = readMarkers(html);
    for (let i = 1; i + 1 < markers.length; i += 2) {
      const between = html.slice(markers[i].end, markers[i + 1].index);
      if (between.trim() === '') assert.match(between, /\n[ \t]*\n/, `entre ${markers[i].name} e ${markers[i + 1].name}`);
    }
  });

  test(`${page}: lang pt-BR, charset, viewport e noindex`, () => {
    assert.match(html, /<html lang="pt-BR">/);
    assert.match(html, /<meta charset="utf-8">/);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
    assert.match(html, /<meta name="robots" content="[^"]*noindex[^"]*">/);
  });

  test(`${page}: exatamente um h1`, () => {
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1);
  });

  test(`${page}: sem IDs duplicados`, () => {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  });

  test(`${page}: todo href/src local aponta para um arquivo existente`, () => {
    // Texto original: "/assets/x" é resolvido a partir da raiz (join ignora a "/" extra).
    const missing = localReferences(read(page)).filter((url) => !existsSync(join(root, dirname(page), pathOf(url))));
    assert.deepEqual(missing, []);
  });

  test(`${page}: carrega todos os CSS de assets/css, variables.css primeiro`, () => {
    const linked = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
    const onDisk = readdirSync(join(root, 'assets/css'), { recursive: true })
      .filter((name) => name.endsWith('.css'))
      .map((name) => `assets/css/${name}`);
    assert.equal(linked[0], 'assets/css/variables.css');
    assert.deepEqual([...linked].sort(), [...onDisk].sort());
  });

  test(`${page}: só a Goldman tem preload`, () => {
    const preloads = [...html.matchAll(/<link rel="preload"[^>]*>/g)].map((m) => m[0]);
    assert.equal(preloads.length, 1);
    assert.match(preloads[0], /href="assets\/fonts\/goldman-700\.woff2" as="font" type="font\/woff2" crossorigin/);
  });
}

// Conteúdo entre os marcadores de uma região.
const regionBody = (html, name) =>
  new RegExp(`<!-- @region ${name}:start -->([\\s\\S]*?)<!-- @region ${name}:end -->`).exec(html)?.[1];

test('index.html: o único h1 fica na região do hero (VK-008), seções com IDs congelados, na ordem', () => {
  const html = read('index.html');
  const hero = regionBody(html, 'VK-008 hero');
  assert.ok(hero !== undefined, 'região VK-008 hero ausente');
  assert.equal(hero.match(/<h1[\s>]/g)?.length, 1, 'esperado exatamente um <h1 na região VK-008');
  const main = /<main id="conteudo"[^>]*>([\s\S]*?)<\/main>/.exec(html)[1];
  const ids = [...main.matchAll(/<section id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, SECTION_IDS);
});

test('index.html: a região header:brand-nav abre o <header> (skip link antes da marca)', () => {
  const html = read('index.html');
  assert.match(html, /<header class="site-header">\s*<!-- @region VK-006 header:brand-nav:start -->/);
  const header = /<header class="site-header">([\s\S]*?)<\/header>/.exec(html)[1];
  // Fora das regiões, o header só tem a faixa quadriculada (fora da grade).
  const fixed = header.replace(/<!-- @region (VK-\d{3} [\w:-]+):start -->[\s\S]*?<!-- @region \1:end -->/g, '').trim();
  assert.equal(fixed, '<div class="flagstrip site-header__flagstrip" aria-hidden="true"></div>');
});

test('index.html: #avaliacoes fica oculta até existir o link oficial do Google', () => {
  assert.match(read('index.html'), /<section id="avaliacoes"[^>]*\shidden[\s>]/);
});

test('url() locais dos CSS apontam para arquivos existentes', () => {
  const cssFiles = readdirSync(join(root, 'assets/css'), { recursive: true }).filter((n) => n.endsWith('.css'));
  const missing = [];
  for (const name of cssFiles) {
    const file = join(root, 'assets/css', name);
    for (const [, url] of readFileSync(file, 'utf8').matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      if (/^(?:data:|[a-z]+:|\/\/|#)/i.test(url)) continue;
      const target = join(dirname(file), pathOf(url));
      if (!existsSync(target)) missing.push(`${name} → ${relative(root, target)}`);
    }
  }
  assert.deepEqual(missing, []);
});
