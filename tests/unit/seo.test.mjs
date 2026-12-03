// SEO técnico com a indexação desligada (VK-015): metadados por página, ícones,
// manifest, robots.txt e JSON-LD conferido contra assets/js/business.js.
// Lê os arquivos como texto, sem navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADDRESS, INSTAGRAM, OPENING_HOURS_SCHEMA, WHATSAPP } from '../../assets/js/business.js';
import { readHeader } from '../../scripts/png-tools.mjs';
import { fromRoot } from './root-paths.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');

const PAGES = ['index.html', 'privacidade.html', '404.html'];
// Páginas compartilháveis (com Open Graph). A 404 não tem og:*.
const SHAREABLE = ['index.html', 'privacidade.html'];
// Únicos hosts absolutos permitidos: o vocabulário do schema.org e o Instagram oficial.
const ALLOWED_URL = /^https:\/\/(?:schema\.org|www\.instagram\.com\/velocikart\.racing\/)/;

const seoRegion = (html) =>
  /<!-- @region VK-015 head:seo:start -->([\s\S]*?)<!-- @region VK-015 head:seo:end -->/.exec(html)?.[1] ?? '';

const metaContent = (html, attr, key) =>
  [...html.matchAll(new RegExp(`<meta ${attr}="${key.replace(/[.:]/g, '\\$&')}" content="([^"]*)">`, 'g'))].map((m) => m[1]);

const titles = (html) => [...html.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => m[1]);

const jsonLdBlocks = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);

const pngSize = (path) => {
  const { width, height } = readHeader(readFileSync(join(root, path)));
  return `${width}x${height}`;
};

// Todas as chaves de um objeto JSON, em qualquer profundidade.
const allKeys = (value) =>
  value && typeof value === 'object'
    ? Object.entries(value).flatMap(([k, v]) => [...(Array.isArray(value) ? [] : [k]), ...allKeys(v)])
    : [];

for (const page of PAGES) {
  const html = read(page);
  const region = seoRegion(html);

  test(`${page}: noindex, nofollow mantido (interruptor desligado)`, () => {
    assert.deepEqual(metaContent(html, 'name', 'robots'), ['noindex, nofollow']);
  });

  test(`${page}: um title e uma description, dentro dos limites de exibição`, () => {
    const [title, ...extraTitles] = titles(html);
    const [description, ...extraDescriptions] = metaContent(html, 'name', 'description');
    assert.deepEqual([extraTitles, extraDescriptions], [[], []]);
    assert.ok(title && title.length <= 60, `title com ${title?.length} caracteres`);
    assert.ok(description && description.length >= 50 && description.length <= 160, `description com ${description?.length} caracteres`);
    assert.match(title, /Velocikart/);
  });

  test(`${page}: favicon, apple-touch-icon e manifest apontam para os ativos da VK-003`, () => {
    // A 404 usa caminhos a partir da raiz (VK-017): compara sem a "/" inicial.
    const region = page === '404.html' ? fromRoot(seoRegion(html)) : seoRegion(html);
    assert.match(region,/<link rel="icon" href="assets\/img\/favicon-32\.png" sizes="32x32" type="image\/png">/);
    assert.match(region, /<link rel="apple-touch-icon" href="assets\/img\/apple-touch-icon\.png">/);
    assert.match(region, /<link rel="manifest" href="site\.webmanifest">/);
    assert.equal(pngSize('assets/img/favicon-32.png'), '32x32');
    assert.equal(pngSize('assets/img/apple-touch-icon.png'), '180x180');
  });

  test(`${page}: nenhuma URL com domínio inventado (canonical, og:url, og:image, twitter:*)`, () => {
    assert.doesNotMatch(html, /rel="canonical"|property="og:(?:url|image)|name="twitter:/);
    // Só o <head>: é onde canonical, og:* e twitter:* vivem. Os links do corpo
    // (WhatsApp, Maps, Instagram, crédito) são conferidos pelos testes de cada seção.
    const head = html.slice(0, html.indexOf('</head>'));
    const urls = [...head.matchAll(/https?:\/\/[^\s"'<>]+/g)].map((m) => m[0]);
    assert.deepEqual(urls.filter((url) => !ALLOWED_URL.test(url)), []);
  });

  test(`${page}: metadados SEO só dentro da região VK-015 head:seo`, () => {
    const outside = html.replace(region, '');
    assert.doesNotMatch(outside, /<title>|name="description"|name="robots"|property="og:|rel="(?:icon|apple-touch-icon|manifest)"|application\/ld\+json/);
  });
}

test('title e description são únicos entre as páginas', () => {
  const all = PAGES.map((page) => read(page));
  const t = all.map((html) => titles(html)[0]);
  const d = all.map((html) => metaContent(html, 'name', 'description')[0]);
  assert.equal(new Set(t).size, PAGES.length, JSON.stringify(t));
  assert.equal(new Set(d).size, PAGES.length, JSON.stringify(d));
});

for (const page of SHAREABLE) {
  test(`${page}: Open Graph sem domínio, igual ao title e à description`, () => {
    const html = read(page);
    assert.deepEqual(metaContent(html, 'property', 'og:title'), titles(html));
    assert.deepEqual(metaContent(html, 'property', 'og:description'), metaContent(html, 'name', 'description'));
    assert.deepEqual(metaContent(html, 'property', 'og:type'), ['website']);
    assert.deepEqual(metaContent(html, 'property', 'og:site_name'), ['Velocikart']);
    assert.deepEqual(metaContent(html, 'property', 'og:locale'), ['pt_BR']);
  });
}

test('404.html: sem Open Graph (página que não deve ser compartilhada)', () => {
  assert.doesNotMatch(read('404.html'), /property="og:/);
});

test('JSON-LD: só no index.html, um bloco, que faz parse', () => {
  assert.equal(jsonLdBlocks(read('index.html')).length, 1);
  assert.equal(jsonLdBlocks(read('privacidade.html')).length, 0);
  assert.equal(jsonLdBlocks(read('404.html')).length, 0);
  assert.doesNotThrow(() => JSON.parse(jsonLdBlocks(read('index.html'))[0]));
});

test('JSON-LD: bate com business.js (nome, telefone, endereço, horário, Instagram)', () => {
  const data = JSON.parse(jsonLdBlocks(read('index.html'))[0]);
  assert.equal(data['@context'], 'https://schema.org');
  assert.equal(data['@type'], 'SportsActivityLocation');
  assert.equal(data.name, 'Velocikart');
  assert.equal(data.telephone, WHATSAPP.international);
  assert.deepEqual(data.address, {
    '@type': 'PostalAddress',
    streetAddress: `${ADDRESS.street}, ${ADDRESS.district}`,
    addressLocality: ADDRESS.city,
    addressRegion: ADDRESS.state,
    addressCountry: 'BR',
  });
  assert.deepEqual(data.openingHoursSpecification, [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [...OPENING_HOURS_SCHEMA.dayOfWeek],
      opens: OPENING_HOURS_SCHEMA.opens,
      closes: OPENING_HOURS_SCHEMA.closes,
    },
  ]);
  assert.deepEqual(data.sameAs, [`https://www.instagram.com/${INSTAGRAM.handle}/`]);
});

test('JSON-LD: nada não confirmado (avaliação, preço, URL do site, imagem, geo)', () => {
  const data = JSON.parse(jsonLdBlocks(read('index.html'))[0]);
  const forbidden = ['aggregateRating', 'review', 'priceRange', 'offers', 'makesOffer', 'url', 'image', 'logo', 'geo', 'postalCode', 'email'];
  assert.deepEqual(allKeys(data).filter((key) => forbidden.includes(key)), []);
  assert.deepEqual(Object.keys(data).sort(), [
    '@context', '@type', 'address', 'description', 'name', 'openingHoursSpecification', 'sameAs', 'telephone',
  ]);
});

test('JSON-LD: o texto do bloco não fecha o <script> antes da hora nem tem HTML', () => {
  const [block] = jsonLdBlocks(read('index.html'));
  assert.doesNotMatch(block, /<|>/);
});

test('site.webmanifest: JSON válido, relativo à raiz e com ícones existentes nos tamanhos declarados', () => {
  const manifest = JSON.parse(read('site.webmanifest'));
  assert.equal(manifest.name, 'Velocikart');
  assert.equal(manifest.short_name, 'Velocikart');
  assert.equal(manifest.lang, 'pt-BR');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.ok(['browser', 'minimal-ui', 'standalone', 'fullscreen'].includes(manifest.display));
  assert.deepEqual(manifest.icons.map((icon) => icon.sizes), ['192x192', '512x512']);
  for (const icon of manifest.icons) {
    assert.ok(existsSync(join(root, icon.src)), icon.src);
    assert.equal(icon.type, 'image/png');
    assert.equal(pngSize(icon.src), icon.sizes, icon.src);
    assert.doesNotMatch(icon.src, /^(?:[a-z]+:|\/\/|\/)/i, 'ícone com URL absoluta');
  }
});

test('site.webmanifest: sem cor literal (HEX só em variables.css) e sem URL absoluta', () => {
  const raw = read('site.webmanifest');
  assert.doesNotMatch(raw, /#[0-9a-f]{3,8}\b|rgba?\(|https?:/i);
});

test('robots.txt: rastreamento liberado (para o noindex ser lido) e sem Sitemap até haver domínio', () => {
  const rules = read('robots.txt')
    .split('\n')
    .map((line) => line.replace(/#.*/, '').trim())
    .filter(Boolean);
  assert.deepEqual(rules, ['User-agent: *', 'Allow: /']);
});

test('sitemap.xml ainda não existe (exige o domínio definitivo)', () => {
  assert.equal(existsSync(join(root, 'sitemap.xml')), false);
});
