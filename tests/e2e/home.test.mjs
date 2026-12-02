// Teste de exemplo do harness: abre a página inicial no Chrome e lê o DOM.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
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

test('a página inicial abre em pt-BR, com título e h1', async () => {
  await page.goto(`${server.url}/`);
  assert.equal(await page.evaluate('document.documentElement.lang'), 'pt-BR');
  assert.match(await page.evaluate('document.title'), /Velocikart/);
  assert.equal(await page.evaluate('document.querySelector("h1")?.textContent.trim()'), 'Velocikart');
});

test('a indexação continua desligada (noindex)', async () => {
  await page.goto(`${server.url}/`);
  const robots = await page.evaluate('document.querySelector(\'meta[name="robots"]\')?.content');
  assert.match(robots ?? '', /noindex/);
});

test('a emulação de prefers-color-scheme funciona (base da VK-005)', async () => {
  await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
  await page.goto(`${server.url}/`);
  assert.equal(await page.evaluate('matchMedia("(prefers-color-scheme: dark)").matches'), true);
  await page.emulateMedia({ 'prefers-color-scheme': 'light' });
  assert.equal(await page.evaluate('matchMedia("(prefers-color-scheme: light)").matches'), true);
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

test('o servidor de teste não expõe arquivos ocultos nem sai da raiz', async () => {
  for (const path of ['/.git/HEAD', '/.claude/settings.json', '/%2egit/HEAD', '/../package.json', '/%2e%2e/package.json', '/assets/../../package.json']) {
    assert.equal(await rawStatus(path), 404, path);
  }
  assert.equal(await rawStatus('/index.html'), 200);
});
