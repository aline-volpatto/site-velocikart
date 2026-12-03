// Footer (VK-007): o HTML estático da região do footer bate com business.js
// e não traz nenhum dado ou link além dos confirmados. Lê o HTML como texto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADDRESS, INSTAGRAM, OPENING_HOURS, WHATSAPP } from '../../assets/js/business.js';
import { buildWhatsAppLink } from '../../assets/js/whatsapp.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const html = readFileSync(join(root, 'index.html'), 'utf8');

const START = '<!-- @region VK-007 footer:start -->';
const END = '<!-- @region VK-007 footer:end -->';
const region = html.slice(html.indexOf(START) + START.length, html.indexOf(END));

// Texto visível da região: sem comentários, sem tags e com espaços normalizados.
const text = region
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<[^>]+>/g, '')
  .replace(/\s+/g, ' ')
  .trim();

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const anchors = [...region.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({
  attrs: m[1],
  inner: m[2],
  href: m[1].match(/\shref="([^"]*)"/)?.[1]?.replaceAll("&amp;", "&"), // valor do atributo, com &amp; decodificado
}));

const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM.handle}/`;

test('a região do footer existe e fica dentro do <footer class="site-footer">', () => {
  assert.ok(html.indexOf(START) > html.indexOf('<footer class="site-footer">'));
  assert.ok(html.indexOf(END) < html.indexOf('</footer>'));
  assert.ok(region.trim().length > 0);
});

test('localidade e horário são os de business.js', () => {
  assert.ok(text.includes(`${ADDRESS.street} · ${ADDRESS.district} · ${ADDRESS.city}/${ADDRESS.state}`), text);
  assert.ok(text.includes(`${capitalize(OPENING_HOURS.openDays)}, das ${OPENING_HOURS.opens} às ${OPENING_HOURS.closes}`), text);
  assert.ok(text.includes(`${capitalize(OPENING_HOURS.closedDays)}: fechado`), text);
});

test('WhatsApp: número de business.js e link de buildWhatsAppLink()', () => {
  const wa = anchors.filter((a) => a.href?.startsWith('https://wa.me/'));
  assert.equal(wa.length, 1);
  assert.equal(wa[0].href, buildWhatsAppLink());
  assert.ok(wa[0].inner.includes(WHATSAPP.display));
  // Nenhum outro número de WhatsApp em lugar nenhum da página.
  const all = [...html.matchAll(/wa\.me\/(\d+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(all)], [WHATSAPP.e164]);
});

test('Instagram: perfil de business.js', () => {
  const ig = anchors.filter((a) => a.href?.includes('instagram.com'));
  assert.equal(ig.length, 1);
  assert.equal(ig[0].href, INSTAGRAM_URL);
  assert.ok(ig[0].inner.includes(`@${INSTAGRAM.handle}`));
});

// "Como chegar" (issue #10): busca pública do Google Maps montada só com o endereço de business.js.
const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query='
  + encodeURIComponent(`${ADDRESS.street}, ${ADDRESS.district}, ${ADDRESS.city} - ${ADDRESS.state}`);

test('"Como chegar": busca pública do Google Maps com o endereço de business.js', () => {
  const maps = anchors.filter((a) => a.href?.includes('google.com/maps'));
  assert.equal(maps.length, 1);
  assert.equal(maps[0].href, MAPS_URL);
  assert.ok(maps[0].inner.startsWith('Como chegar'));
});

// Crédito de desenvolvimento, com os links fornecidos pela responsável (03/12/2026).
const CREDIT_URLS = ['https://github.com/aline-volpatto', 'https://portfolio-aline-volpatto.netlify.app/'];

test('crédito: copyright e "Desenvolvido por Aline Volpatto" com ícones do GitHub e do portfólio', () => {
  assert.ok(text.includes('© 2026 Aline Volpatto · Desenvolvido por Aline Volpatto'), text);
  for (const url of CREDIT_URLS) {
    const link = anchors.find((a) => a.href === url);
    assert.ok(link, url);
    assert.match(link.attrs, /class="site-footer__icon-link"/);
    // Só ícone: o SVG é decorativo e o nome acessível vem do texto oculto.
    assert.match(link.inner, /<svg\b[^>]*aria-hidden="true"[^>]*focusable="false"/);
    assert.match(link.inner, /<span class="visually-hidden">(GitHub|Portfólio) de Aline Volpatto \(abre em nova aba\)<\/span>/);
  }
});

test('só os links confirmados: WhatsApp, Instagram, Como chegar, aviso de privacidade e crédito', () => {
  assert.deepEqual(
    anchors.map((a) => a.href).sort(),
    [buildWhatsAppLink(), INSTAGRAM_URL, MAPS_URL, 'privacidade.html', ...CREDIT_URLS].sort(),
  );
  // Nada de e-mail, telefone fixo, mapa embutido ou CNPJ (não confirmados).
  assert.doesNotMatch(region, /mailto:|tel:|<iframe|cnpj/i);
  assert.doesNotMatch(text, /[\w.+-]+@[\w-]+\.\w/);
});

test('links externos abrem em nova aba com rel="noopener noreferrer" e avisam o leitor de tela', () => {
  const external = anchors.filter((a) => /^https?:/.test(a.href));
  assert.equal(external.length, 5);
  for (const a of external) {
    assert.match(a.attrs, /\starget="_blank"/, a.href);
    assert.match(a.attrs, /\srel="noopener noreferrer"/, a.href);
    assert.match(a.inner, /<span class="visually-hidden">[^<]*abre em nova aba\)<\/span>/, a.href);
  }
  const local = anchors.filter((a) => !/^https?:/.test(a.href));
  for (const a of local) assert.doesNotMatch(a.attrs, /target=/, a.href);
});

test('logo do footer: logo-54 com @2x, dimensões do arquivo e sem distorção', () => {
  const img = region.match(/<img\b[^>]*>/)?.[0] ?? '';
  assert.match(img, /\ssrc="assets\/img\/logo-54\.png"/);
  assert.match(img, /\ssrcset="assets\/img\/logo-54\.png 1x, assets\/img\/logo-54@2x\.png 2x"/);
  assert.match(img, /\swidth="57"/);
  assert.match(img, /\sheight="54"/);
  assert.match(img, /\salt=""/);
});

test('a região do footer não tem script, estilo inline nem innerHTML', () => {
  assert.doesNotMatch(region, /<script|\sstyle=|innerHTML|\son[a-z]+=/i);
});
