// Seção Avaliações (VK-013): oculta até existir o link oficial do Google,
// sem dados de avaliação inventados e sem link para o Google.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';
import { ADDRESS } from '../../assets/js/business.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const source = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
let server;
let browser;
let page;

before(async () => {
  server = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
});

afterEach(async () => {
  await page?.send('Emulation.clearDeviceMetricsOverride');
});

after(async () => {
  await browser?.close();
  await server?.close();
});

const json = async (expression) => JSON.parse(await page.evaluate(`JSON.stringify(${expression})`));

// Aperta Tab `count` vezes e devolve, a cada passo, se o foco caiu dentro de #avaliacoes.
async function tabThrough(count) {
  await page.evaluate('document.activeElement?.blur(), true');
  const landed = [];
  for (let i = 0; i < count; i += 1) {
    for (const type of ['keyDown', 'keyUp']) {
      await page.send('Input.dispatchKeyEvent', {
        type,
        key: 'Tab',
        code: 'Tab',
        windowsVirtualKeyCode: 9,
        nativeVirtualKeyCode: 9,
      });
    }
    landed.push(await page.evaluate('Boolean(document.activeElement?.closest("#avaliacoes"))'));
  }
  return landed;
}

const showSection = 'document.getElementById("avaliacoes").removeAttribute("hidden"), true';

// Itens de teste criados só no DOM do teste (sem innerHTML), para medir a grade.
const addTestItems = `(() => {
  const list = document.querySelector('#avaliacoes .reviews-list');
  for (let i = 0; i < 3; i += 1) {
    const item = document.createElement('li');
    item.className = 'reviews-item';
    const quote = document.createElement('blockquote');
    quote.className = 'reviews-quote';
    const text = document.createElement('p');
    text.textContent = 'Item de teste ' + i;
    quote.append(text);
    const author = document.createElement('p');
    author.className = 'reviews-author';
    author.textContent = 'Teste';
    item.append(quote, author);
    list.append(item);
  }
  return true;
})()`;

const columns = `getComputedStyle(document.querySelector('#avaliacoes .reviews-list')).gridTemplateColumns.split(' ').length`;

test('#avaliacoes tem display: none e fica fora da ordem de Tab', async () => {
  await page.goto(`${server.url}/`);
  const state = await json(`(() => {
    const section = document.getElementById('avaliacoes');
    return {
      hidden: section.hidden,
      display: getComputedStyle(section).display,
      visible: section.checkVisibility(),
      focusables: section.querySelectorAll('a[href], button, input, select, textarea, [tabindex]').length,
      total: document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]').length,
    };
  })()`);
  assert.equal(state.hidden, true);
  assert.equal(state.display, 'none');
  assert.equal(state.visible, false);
  assert.equal(state.focusables, 0);
  const landed = await tabThrough(state.total + 3);
  assert.deepEqual(landed.filter(Boolean), []);
});

test('a página não tem nota, contagem, estrelas, textos de avaliação nem aggregateRating', async () => {
  await page.goto(`${server.url}/`);
  // Números e palavras só na região da VK-013 (outras seções podem ter números legítimos);
  // estrelas e schema de avaliação, na página inteira.
  const region = source.slice(source.indexOf('@region VK-013 reviews:start'), source.indexOf('@region VK-013 reviews:end'));
  assert.ok(region.length > 0);
  const renderedSection = await page.evaluate('document.getElementById("avaliacoes").outerHTML');
  for (const html of [region, renderedSection]) {
    assert.doesNotMatch(html, /\bnota\b/i);
    assert.doesNotMatch(html, /\b4[,.]\d\b/);
    assert.doesNotMatch(html, /\b384\b/);
  }
  const rendered = await page.evaluate('document.documentElement.outerHTML');
  for (const html of [source, rendered]) {
    assert.doesNotMatch(html, /[★☆]/);
    assert.doesNotMatch(html, /aggregateRating|ratingValue|reviewCount/i);
  }
  assert.equal(await page.evaluate('document.querySelectorAll("#avaliacoes li, #avaliacoes blockquote").length'), 0);
});

// A única exceção é a busca pública do Maps do footer ("Como chegar", VK-007), com a
// URL exata montada de business.js; o que este teste barra é link de avaliação ou perfil
// do Google antes da ativação (query_place_id, writereview, /place/, g.page...).
const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query='
  + encodeURIComponent(`${ADDRESS.street}, ${ADDRESS.district}, ${ADDRESS.city} - ${ADDRESS.state}`);
const isMapsSearch = (url) => url.replaceAll('&amp;', '&') === MAPS_URL;

test('nenhum href aponta para domínio do Google (exceto a busca pública do Maps)', async () => {
  await page.goto(`${server.url}/`);
  const links = await json('[...document.querySelectorAll("[href]")].map((el) => ({ href: el.href, footer: !!el.closest(".site-footer") }))');
  const google = /(^|\.)(google\.[a-z.]+|goo\.gl|g\.page|g\.co)$/i;
  // A exceção vale só para a URL exata, e só dentro do footer.
  assert.deepEqual(links.filter(({ href, footer }) => google.test(new URL(href).hostname) && !(footer && isMapsSearch(href))), []);
  const inSource = [...source.matchAll(/https?:\/\/[^\s"'<>]*(?:google\.|goo\.gl|g\.page)[^\s"'<>]*/gi)].map((m) => m[0]);
  assert.deepEqual(inSource.filter((url) => !isMapsSearch(url)), []);
  assert.doesNotMatch(source, /query_place_id|writereview|\/maps\/place\//i);
  assert.equal(await page.evaluate('document.querySelector("#avaliacoes .reviews-cta").hasAttribute("href")'), false);
});

test('ativada em 360px, a seção mostra o título sem estourar a largura e o botão sem href não recebe foco', async () => {
  await page.setViewport(360, 800);
  await page.goto(`${server.url}/`);
  await page.evaluate(showSection);
  const layout = await json(`(() => {
    const section = document.getElementById('avaliacoes');
    const title = section.querySelector('h2');
    const cta = section.querySelector('.reviews-cta').getBoundingClientRect();
    const box = title.getBoundingClientRect();
    return {
      viewport: document.documentElement.clientWidth,
      pageScroll: document.documentElement.scrollWidth,
      sectionScroll: section.scrollWidth,
      sectionWidth: section.clientWidth,
      title: title.textContent.trim(),
      titleVisible: title.checkVisibility() && box.width > 0 && box.height > 0,
      titleLeft: box.left, titleRight: box.right,
      ctaLeft: cta.left, ctaRight: cta.right, ctaHeight: cta.height,
      listDisplay: getComputedStyle(section.querySelector('.reviews-list')).display,
    };
  })()`);
  assert.equal(layout.viewport, 360);
  assert.ok(layout.pageScroll <= layout.viewport, `página com ${layout.pageScroll}px`);
  assert.ok(layout.sectionScroll <= layout.sectionWidth, `seção com ${layout.sectionScroll}px`);
  assert.equal(layout.title, 'Avaliações');
  assert.ok(layout.titleVisible);
  assert.ok(layout.titleLeft >= 0 && layout.titleRight <= 360);
  assert.ok(layout.ctaLeft >= 0 && layout.ctaRight <= 360);
  assert.ok(layout.ctaHeight >= 24);
  assert.equal(layout.listDisplay, 'none', 'lista vazia não aparece');
  const landed = await tabThrough(5);
  assert.deepEqual(landed.filter(Boolean), []);
});

test('com itens, a lista tem 1 coluna em 360px, 2 em 768px e 3 em 1024px, sem estourar', async () => {
  for (const [width, expected] of [[360, 1], [768, 2], [1024, 3], [1440, 3]]) {
    await page.setViewport(width, 900);
    await page.goto(`${server.url}/`);
    await page.evaluate(showSection);
    await page.evaluate(addTestItems);
    assert.equal(await page.evaluate(columns), expected, `${width}px`);
    // Compara com a área útil: a partir de 768px a barra de rolagem ocupa parte da largura.
    const { scroll, client } = await json('({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth })');
    assert.ok(scroll <= client, `${width}px: página com ${scroll}px em ${client}px`);
  }
});

test('a seção só pode ficar visível com o botão apontando para um link https', async () => {
  await page.goto(`${server.url}/`);
  const state = await json(`(() => {
    const section = document.getElementById('avaliacoes');
    const cta = section.querySelector('.reviews-cta');
    return { hidden: section.hidden, href: cta.getAttribute('href') };
  })()`);
  if (!state.hidden) assert.match(state.href ?? '', /^https:\/\//, 'remover o hidden exige o link oficial no botão');
  else assert.equal(state.href, null);
});
