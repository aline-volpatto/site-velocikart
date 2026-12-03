// 404 em endereços aninhados (VK-017). Como a Netlify, o servidor de teste
// devolve o 404.html com status 404 para qualquer caminho inexistente; com os
// caminhos a partir da raiz, a página funciona em /a/b/c como em /404.html.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { RECORD_VIOLATIONS, loadSiteHeaders } from './netlify-headers.mjs';
import { startServer } from './static-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const NESTED = ['/a/b/c', '/pista/', '/assets/nao-existe.css'];
let server;
let browser;
let page;

before(async () => {
  server = await startServer({ root, headers: loadSiteHeaders(root) });
  browser = await launchBrowser();
  page = await browser.newPage();
  await page.addInitScript(RECORD_VIOLATIONS);
});

afterEach(async () => {
  await page.resetMedia();
  await page.send('Emulation.clearDeviceMetricsOverride');
  await page.send('Storage.clearDataForOrigin', { origin: server.url, storageTypes: 'local_storage' });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

// Aceita expressão síncrona ou promessa.
const json = async (expression) => JSON.parse(await page.evaluate(`Promise.resolve(${expression}).then((v) => JSON.stringify(v))`));

async function waitUntil(expression, label, timeout = 3_000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await page.evaluate(expression)) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.fail(`não aconteceu a tempo: ${label}`);
}

test('caminho inexistente: status 404 com o conteúdo do 404.html; arquivo existente segue 200', async () => {
  const [missing, page404, existing] = await Promise.all(
    ['/a/b/c', '/404.html', '/privacidade.html'].map((path) => fetch(`${server.url}${path}`)),
  );
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get('content-type'), /^text\/html/);
  assert.equal(await missing.text(), await page404.text());
  assert.equal(existing.status, 200);
});

for (const path of NESTED) {
  test(`${path}: 404 com CSS, fontes, scripts, header, footer e tema`, async () => {
    await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
    const status = await page.goto(`${server.url}${path}`, { allowHttpError: true });
    assert.equal(status, 404);
    await page.evaluate('document.fonts.ready');
    const state = await json(`(async () => {
      await document.fonts.load('700 16px Goldman');
      const visible = (sel) => { const el = document.querySelector(sel); return !!el && el.getClientRects().length > 0; };
      return {
        title: document.querySelector('h1').textContent.trim(),
        goldman: document.fonts.check('700 16px Goldman'),
        headerDisplay: getComputedStyle(document.querySelector('.site-header')).display,
        header: visible('.site-header__brand') && visible('.site-header__flagstrip'),
        logo: document.querySelector('.site-header__logo').naturalWidth > 0,
        footer: visible('.site-footer__inner'),
        theme: document.documentElement.dataset.theme,
        toggle: visible('[data-theme-toggle]'),
        home: document.querySelector('main a').href,
        brand: document.querySelector('.site-header__brand').href,
        privacy: document.querySelector('.site-footer__legal').href,
      };
    })()`);
    assert.deepEqual(state, {
      title: 'Página não encontrada',
      goldman: true,
      headerDisplay: 'grid',
      header: true,
      logo: true,
      footer: true,
      theme: 'dark',
      toggle: true,
      home: `${server.url}/index.html`,
      brand: `${server.url}/index.html`,
      privacy: `${server.url}/privacidade.html`,
    });
    // Todo recurso local carregou da raiz, sem nenhum pedido relativo a /a/b/.
    const resources = await page.evaluate('performance.getEntriesByType("resource").map((e) => e.name + " " + e.responseStatus)');
    assert.ok(resources.length > 10, `recursos: ${resources.length}`);
    assert.deepEqual(resources.filter((r) => !r.endsWith(' 200')), []);

    await page.evaluate(`document.querySelector('[data-theme-value="light"]').click()`);
    await waitUntil('getComputedStyle(document.body).backgroundColor === "rgb(255, 255, 255)"', 'tema claro');

    // Servida em endereço aninhado, com os headers da Netlify: nenhuma violação de CSP.
    assert.deepEqual(await json('window.__violations'), []);
  });
}

test('/a/b/c: "Voltar ao início" leva a /index.html', async () => {
  await page.goto(`${server.url}/a/b/c`, { allowHttpError: true });
  await page.evaluate(`document.querySelector('main a').click()`);
  await waitUntil('location.pathname === "/index.html" && document.readyState === "complete"', 'navegação para o início');
  assert.equal(await page.evaluate('document.querySelectorAll("#inicio").length'), 1);
});

test('/a/b/c: menu mobile leva a /index.html#pista', async () => {
  await page.setViewport(360, 740);
  await page.goto(`${server.url}/a/b/c`, { allowHttpError: true });
  await page.evaluate(`document.querySelector('.site-header__menu-toggle').click()`);
  const href = await page.evaluate(`[...document.querySelectorAll('#menu-principal a')].find((a) => a.textContent.trim() === 'Pista').href`);
  assert.equal(href, `${server.url}/index.html#pista`);
});
