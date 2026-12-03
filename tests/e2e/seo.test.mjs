// SEO no Chrome (VK-015): metadados lidos pelo navegador, ícones, manifest e
// robots.txt servidos, JSON-LD com parse e compatível com a CSP planejada da
// VK-017 (script-src 'self', sem 'unsafe-inline' nem hash).
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';
import { WHATSAPP } from '../../assets/js/business.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const PAGES = ['/', '/privacidade.html', '/404.html'];
// CSP mínima compatível com TECHNICAL_SPEC §13.1. A VK-017 define a final.
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'";

let server;
let browser;
let page;

before(async () => {
  server = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
});

after(async () => {
  await browser?.close();
  await server?.close();
});

// Status e Content-Type de um recurso, pedido de dentro da página.
const head = (url) => page.evaluate(`fetch(${JSON.stringify(url)}).then((r) => ({ status: r.status, type: r.headers.get('content-type') }))`);

for (const path of PAGES) {
  test(`${path}: title, description e noindex lidos pelo navegador`, async () => {
    await page.goto(`${server.url}${path}`);
    const meta = await page.evaluate(`({
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.content,
      robots: [...document.querySelectorAll('meta[name="robots"]')].map((m) => m.content),
    })`);
    assert.match(meta.title, /Velocikart/);
    assert.ok(meta.description?.length > 0);
    assert.deepEqual(meta.robots, ['noindex, nofollow']);
  });

  test(`${path}: favicon, apple-touch-icon e manifest respondem com o tipo certo`, async () => {
    await page.goto(`${server.url}${path}`);
    const links = await page.evaluate(`Object.fromEntries(
      ['icon', 'apple-touch-icon', 'manifest'].map((rel) => [rel, document.querySelector('link[rel="' + rel + '"]')?.href])
    )`);
    for (const [rel, url] of Object.entries(links)) {
      assert.ok(url?.startsWith(`${server.url}/`), `${rel}: ${url}`);
      const { status, type } = await head(url);
      assert.equal(status, 200, url);
      assert.equal(type, rel === 'manifest' ? 'application/manifest+json' : 'image/png', url);
    }
  });
}

test('manifest: o Chrome lê o manifest sem erros, com os dois ícones', async () => {
  await page.goto(`${server.url}/`);
  const { url, errors, data } = await page.send('Page.getAppManifest');
  assert.equal(url, `${server.url}/site.webmanifest`);
  assert.deepEqual(errors, []);
  const manifest = JSON.parse(data);
  assert.equal(manifest.name, 'Velocikart');
  for (const icon of manifest.icons) {
    const { status, type } = await head(new URL(icon.src, url).href);
    assert.equal(status, 200, icon.src);
    assert.equal(type, 'image/png');
  }
});

test('robots.txt é servido como texto e libera o rastreamento', async () => {
  await page.goto(`${server.url}/`);
  const result = await page.evaluate(`fetch('/robots.txt').then(async (r) => ({ status: r.status, type: r.headers.get('content-type'), text: await r.text() }))`);
  assert.equal(result.status, 200);
  assert.match(result.type, /^text\/plain/);
  assert.match(result.text, /^User-agent: \*$/m);
  assert.doesNotMatch(result.text, /^Disallow:\s*\/\s*$/m);
});

test('JSON-LD: o navegador faz o parse e lê o telefone de business.js', async () => {
  await page.goto(`${server.url}/`);
  const data = await page.evaluate(`[...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent))`);
  assert.equal(data.length, 1);
  assert.equal(data[0]['@type'], 'SportsActivityLocation');
  assert.equal(data[0].telephone, WHATSAPP.international);
});

// Serve o index.html real com a CSP em cabeçalho HTTP (Fetch.fulfillRequest) e
// coleta as violações com um ReportingObserver (buffered: pega as anteriores).
test("CSP script-src 'self': o JSON-LD e o <head> de SEO não geram violação", async () => {
  const html = readFileSync(`${root}index.html`);
  await page.send('Fetch.enable', { patterns: [{ urlPattern: '*', resourceType: 'Document', requestStage: 'Request' }] });
  try {
    const paused = page.connection.waitFor('Fetch.requestPaused', page.sessionId);
    const navigation = page.goto(`${server.url}/`);
    const { requestId } = await paused;
    await page.send('Fetch.fulfillRequest', {
      requestId,
      responseCode: 200,
      responseHeaders: [
        { name: 'Content-Type', value: 'text/html; charset=utf-8' },
        { name: 'Content-Security-Policy', value: CSP },
      ],
      body: html.toString('base64'),
    });
    await navigation;
  } finally {
    await page.send('Fetch.disable');
  }

  const collect = `new Promise((resolve) => {
    const seen = [];
    const observer = new ReportingObserver((reports) => seen.push(...reports), { types: ['csp-violation'], buffered: true });
    observer.observe();
    setTimeout(() => {
      seen.push(...observer.takeRecords());
      observer.disconnect();
      resolve(seen.map((r) => r.body.effectiveDirective + ' ' + (r.body.blockedURL || '')));
    }, 300);
  })`;

  assert.equal(await page.evaluate('document.querySelectorAll(\'script[type="application/ld+json"]\').length'), 1);
  assert.equal(await page.evaluate('JSON.parse(document.querySelector(\'script[type="application/ld+json"]\').textContent).name'), 'Velocikart');
  assert.deepEqual(await page.evaluate(collect), []);

  // Controle: um script inline de verdade é bloqueado e aparece no coletor,
  // então a lista vazia acima não é falso negativo.
  await page.evaluate(`(() => { const s = document.createElement('script'); s.textContent = 'window.__inline = 1'; document.head.append(s); })()`);
  assert.equal(await page.evaluate('window.__inline'), undefined);
  const control = await page.evaluate(collect);
  assert.ok(control.some((v) => v.startsWith('script-src')), JSON.stringify(control));
});
