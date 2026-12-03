// Invariantes das páginas no Chrome: idioma, h1, noindex, tema do sistema,
// recursos locais respondendo e nenhuma requisição externa.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const PAGES = ['/', '/privacidade.html', '/404.html'];
let server;
let browser;
let page;

before(async () => {
  server = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
});

// Cada teste começa sem emulação de mídia, independente da ordem.
afterEach(() => page?.resetMedia());

after(async () => {
  await browser?.close();
  await server?.close();
});

// Envia o caminho exatamente como escrito. O fetch normalizaria "/../x" para "/x"
// antes de enviar, e o teste não chegaria a exercitar a travessia de diretório.
function rawStatus(path) {
  const { hostname, port } = new URL(server.url);
  return new Promise((resolve, reject) => {
    request({ hostname, port, path, method: 'GET' }, (res) => {
      res.resume();
      resolve(res.statusCode);
    }).on('error', reject).end();
  });
}

for (const path of PAGES) {
  test(`${path}: pt-BR, um único h1 e noindex`, async () => {
    await page.goto(`${server.url}${path}`);
    assert.equal(await page.evaluate('document.documentElement.lang'), 'pt-BR');
    assert.equal(await page.evaluate('document.querySelectorAll("h1").length'), 1);
    const robots = await page.evaluate('document.querySelector(\'meta[name="robots"]\')?.content');
    assert.match(robots ?? '', /noindex/);
  });

  test(`${path}: todo CSS/JS referenciado responde 200`, async () => {
    await page.goto(`${server.url}${path}`);
    const urls = await page.evaluate(`[
      ...[...document.querySelectorAll('link[rel="stylesheet"], link[rel="preload"]')].map((l) => l.href),
      ...[...document.querySelectorAll('script[src]')].map((s) => s.src),
    ]`);
    assert.ok(urls.length > 0);
    for (const url of urls) {
      assert.ok(url.startsWith(server.url), `referência externa: ${url}`);
      assert.equal(await rawStatus(new URL(url).pathname), 200, url);
    }
  });

  test(`${path}: nenhuma requisição externa`, async () => {
    await page.goto(`${server.url}${path}`);
    await page.evaluate('document.fonts.ready.then(() => true)');
    const requested = await page.evaluate('performance.getEntriesByType("resource").map((e) => e.name)');
    assert.deepEqual(requested.filter((url) => !url.startsWith(`${server.url}/`)), []);
  });
}

// Com a VK-005, o theme-init.js sempre aplica data-theme; o fallback sem o
// atributo só vale com JS desligado, que é o cenário verificado aqui.
test('sem data-theme (JS desligado), as cores seguem prefers-color-scheme', async () => {
  const background = 'getComputedStyle(document.body).backgroundColor';
  await page.send('Emulation.setScriptExecutionDisabled', { value: true });
  try {
    await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
    await page.goto(`${server.url}/`);
    assert.equal(await page.evaluate('document.documentElement.hasAttribute("data-theme")'), false);
    assert.equal(await page.evaluate('matchMedia("(prefers-color-scheme: dark)").matches'), true);
    assert.equal(await page.evaluate(background), 'rgb(0, 0, 0)');
    assert.equal(await page.evaluate('getComputedStyle(document.documentElement).colorScheme'), 'dark');
    await page.emulateMedia({ 'prefers-color-scheme': 'light' });
    assert.equal(await page.evaluate(background), 'rgb(255, 255, 255)');
    assert.equal(await page.evaluate('getComputedStyle(document.documentElement).colorScheme'), 'light');
  } finally {
    await page.send('Emulation.setScriptExecutionDisabled', { value: false });
  }
});

test('data-theme no <html> tem prioridade sobre o sistema', async () => {
  await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
  await page.goto(`${server.url}/`);
  await page.evaluate('document.documentElement.dataset.theme = "light"');
  assert.equal(await page.evaluate('getComputedStyle(document.body).backgroundColor'), 'rgb(255, 255, 255)');
});

test('o servidor de teste não expõe arquivos ocultos nem sai da raiz', async () => {
  for (const path of ['/.git/HEAD', '/.claude/settings.json', '/%2egit/HEAD', '/../package.json', '/%2e%2e/package.json', '/assets/../../package.json']) {
    assert.equal(await rawStatus(path), 404, path);
  }
  assert.equal(await rawStatus('/index.html'), 200);
});

test('header: faixa quadriculada amarela ocupa a largura toda, no rodapé do header; #avaliacoes oculta', async () => {
  await page.goto(`${server.url}/`);
  const layout = JSON.parse(await page.evaluate(`JSON.stringify((() => {
    const header = document.querySelector('.site-header').getBoundingClientRect();
    const strip = document.querySelector('.site-header__flagstrip');
    const box = strip.getBoundingClientRect();
    return {
      headerBottom: header.bottom, headerWidth: header.width,
      stripBottom: box.bottom, stripLeft: box.left, stripWidth: box.width, stripHeight: box.height,
      fill: getComputedStyle(strip).backgroundColor,
      reviews: getComputedStyle(document.getElementById('avaliacoes')).display,
    };
  })())`));
  assert.equal(layout.stripHeight, 6);
  assert.equal(layout.stripLeft, 0);
  assert.equal(layout.stripWidth, layout.headerWidth);
  assert.equal(layout.stripBottom, layout.headerBottom);
  assert.equal(layout.fill, 'rgb(253, 171, 1)');
  assert.equal(layout.reviews, 'none');
});
