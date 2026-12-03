// Menu principal igual nas três páginas (VK-021): mesmos rótulos, mesmos
// destinos e o item "Avaliações" oculto. Lê os HTML como texto, sem navegador.
// Só os prefixos de caminho mudam de uma página para outra: `index.html` e `/`
// (a VK-017 passa a 404 para caminhos com `/`), e por isso são normalizados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const PAGES = ['index.html', 'privacidade.html', '404.html'];

// "index.html#pista", "/index.html#pista", "/#pista" e "#pista" → "#pista".
function normalizeHref(href) {
  return href.replace(/^(?:\/?index\.html|\/)(?=#|$)/, '');
}

// Itens do <ul id="menu-principal">: { label, href, hidden }.
function readMenu(file) {
  const html = readFileSync(join(root, file), 'utf8');
  const menu = /<ul class="site-header__menu" id="menu-principal">([\s\S]*?)<\/ul>/.exec(html);
  assert.ok(menu, `${file}: menu principal não encontrado`);
  const items = [...menu[1].matchAll(/<li(\s+hidden)?\s*>\s*<a class="site-header__link" href="([^"]+)"[^>]*>([^<]+)<\/a>\s*<\/li>/g)];
  const toggle = /<button class="site-header__menu-toggle"[^>]*>/.exec(html)?.[0] ?? '';
  return {
    toggle,
    nav: /<nav class="site-header__nav" aria-label="([^"]+)">/.exec(html)?.[1] ?? null,
    items: items.map(([, hidden, href, label]) => ({ label: label.trim(), href: normalizeHref(href), hidden: Boolean(hidden) })),
    liCount: (menu[1].match(/<li\b/g) ?? []).length,
  };
}

test('normalizeHref: só os prefixos index.html e / saem', () => {
  assert.equal(normalizeHref('index.html#pista'), '#pista');
  assert.equal(normalizeHref('/index.html#pista'), '#pista');
  assert.equal(normalizeHref('/#pista'), '#pista');
  assert.equal(normalizeHref('#pista'), '#pista');
  assert.equal(normalizeHref('/'), '');
  assert.equal(normalizeHref('index.html'), '');
  assert.equal(normalizeHref('privacidade.html'), 'privacidade.html');
  assert.equal(normalizeHref('/outra/index.html#pista'), '/outra/index.html#pista');
});

test('menu principal igual nas três páginas, com "Avaliações" oculto', () => {
  const [reference, ...others] = PAGES.map(readMenu);
  assert.deepEqual(reference.items, [
    { label: 'Início', href: '#inicio', hidden: false },
    { label: 'Pista', href: '#pista', hidden: false },
    { label: 'Baterias', href: '#baterias', hidden: false },
    { label: 'Lanchonete', href: '#lanchonete', hidden: false },
    { label: 'Empresas', href: '#empresas', hidden: false },
    { label: 'Avaliações', href: '#avaliacoes', hidden: true },
  ]);
  assert.equal(reference.liCount, reference.items.length, 'index.html: item de menu fora do padrão');
  assert.equal(reference.nav, 'Principal');
  others.forEach((menu, i) => {
    const file = PAGES[i + 1];
    assert.deepEqual(menu.items, reference.items, `${file}: menu diferente do index.html`);
    assert.equal(menu.liCount, menu.items.length, `${file}: item de menu fora do padrão`);
    assert.equal(menu.nav, reference.nav, `${file}: rótulo do nav`);
    assert.equal(menu.toggle, reference.toggle, `${file}: botão Menu`);
  });
});
