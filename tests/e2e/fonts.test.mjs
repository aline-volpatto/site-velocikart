// Fontes locais (assets/fonts): carregam do próprio servidor, sem CDN.
// Depende dos arquivos goldman-700.woff2 e rajdhani-{500,600,700}.woff2.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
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
  await page.goto(`${server.url}/`);
});

after(async () => {
  await browser?.close();
  await server?.close();
});

// Força o carregamento da face e devolve o estado de cada FontFace correspondente.
const loadFace = (family, weight) => {
  const descriptor = JSON.stringify(`${weight} 16px ${family}`);
  return `
    document.fonts.load(${descriptor})
      .catch(() => [])
      .then(() => document.fonts.ready)
      .then(() => ({
        check: document.fonts.check(${descriptor}),
        status: [...document.fonts]
          .filter((f) => f.family.replaceAll('"', '') === ${JSON.stringify(family)} && f.weight === ${JSON.stringify(weight)})
          .map((f) => f.status),
      }))`;
};

const FACES = [['Goldman', '700'], ['Rajdhani', '500'], ['Rajdhani', '600'], ['Rajdhani', '700']];

for (const [family, weight] of FACES) {
  test(`${family} ${weight} carrega do servidor local`, async () => {
    const { check, status } = await page.evaluate(loadFace(family, weight));
    assert.deepEqual(status, ['loaded'], `estado da face: ${status.join(', ') || 'não declarada'}`);
    assert.equal(check, true);
  });
}

test('os arquivos de fonte vêm de assets/fonts no mesmo servidor', async () => {
  const fonts = await page.evaluate(
    'performance.getEntriesByType("resource").map((e) => e.name).filter((n) => n.endsWith(".woff2"))',
  );
  assert.ok(fonts.length >= 2, `fontes requisitadas: ${fonts.length}`);
  for (const url of fonts) assert.ok(url.startsWith(`${server.url}/assets/fonts/`), url);
});
