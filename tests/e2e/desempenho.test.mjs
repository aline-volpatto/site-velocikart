// Desempenho (VK-021) medido pelo Chrome DevTools Protocol, sem Lighthouse e
// sem dependências: peso transferido, requisições, fontes e imagens, recursos
// que bloqueiam a renderização, FCP/LCP/CLS e o custo da bandeira animada.
//
// O servidor de teste não comprime (a hospedagem comprime CSS/JS/HTML); por
// isso o relatório traz também o tamanho com gzip, calculado no Node.
// Números locais (127.0.0.1, sem latência de rede): servem para comparar com
// o orçamento e entre versões, não como medida de campo.
// Resultado em tests/e2e/__output__/desempenho.json.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const outDir = fileURLToPath(new URL('./__output__/', import.meta.url));
const PAGES = ['/', '/privacidade.html', '/404.html'];

// Orçamento de um site estático pequeno (docs/AUDITORIA.md › Desempenho).
const BUDGET = Object.freeze({
  totalKB: 250, // tudo o que a página baixa, sem compressão
  totalGzipKB: 150,
  requests: 40, // teto de regressão: sem build, cada componente tem o seu CSS (24 dos 33 pedidos do index são CSS e JS)
  fontsKB: 100,
  imagesKB: 60,
  fcpMs: 1000, // local, sem latência
  cls: 0.1,
});

const report = { generatedAt: new Date().toISOString(), budget: BUDGET, pages: {}, flag: {} };
let server;
let browser;
let page;

before(async () => {
  server = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
  await page.send('Network.enable');
  await page.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.send('Performance.enable');
});

afterEach(async () => {
  await page?.resetMedia();
  await page?.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page?.setViewport(1440, 900);
});

after(async () => {
  try {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(`${outDir}desempenho.json`, JSON.stringify(report, null, 2));
  } finally {
    await browser?.close();
    await server?.close();
  }
});

// Aceita expressão síncrona ou Promise.
const json = async (expression) => JSON.parse(await page.evaluate(`(async () => JSON.stringify(await (${expression})))()`));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const kb = (bytes) => Math.round((bytes / 1024) * 10) / 10;

const gzipSize = (url) => {
  const path = new URL(url).pathname;
  const file = fileURLToPath(new URL(`../../${path.replace(/^\//, '') || 'index.html'}`, import.meta.url));
  return gzipSync(readFileSync(file), { level: 6 }).length;
};

// Espera `expression` ficar verdadeira (sondagem a cada 25 ms), até `timeout`.
async function waitUntil(expression, label, timeout = 5_000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await page.evaluate(expression)) return;
    await wait(25);
  }
  assert.fail(`não aconteceu a tempo: ${label}`);
}

// Carrega a página e devolve as requisições feitas até o fim do evento load
// (loadEventEnd), a primeira pintura e o fim de todas as requisições já
// iniciadas (favicon e manifest costumam vir depois do load).
async function load(path, { width = 1440, height = 900 } = {}) {
  await page.setViewport(width, height);
  const requests = new Map();
  const stops = [
    page.on('Network.requestWillBeSent', ({ requestId, request, type }) => {
      if (!request.url.startsWith('data:')) requests.set(requestId, { url: request.url, type, bytes: 0 });
    }),
    page.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
      const r = requests.get(requestId);
      if (r) Object.assign(r, { bytes: encodedDataLength, done: true });
    }),
    page.on('Network.loadingFailed', ({ requestId }) => {
      const r = requests.get(requestId);
      if (r) r.done = true;
    }),
  ];
  await page.goto(`${server.url}${path}`);
  await waitUntil(`(performance.getEntriesByType('navigation')[0]?.loadEventEnd ?? 0) > 0`, `${path}: loadEventEnd`);
  // Em página pequena, o load pode terminar antes da primeira pintura.
  await waitUntil(`performance.getEntriesByType('paint').some((e) => e.name === 'first-contentful-paint')`, `${path}: FCP`);
  const end = Date.now() + 2_000;
  while ([...requests.values()].some((r) => !r.done) && Date.now() < end) await wait(25);
  stops.forEach((stop) => stop());
  return [...requests.values()].map(({ done, ...r }) => r);
}

for (const path of PAGES) {
  test(`${path}: peso, requisições, bloqueio de renderização e pintura`, async () => {
    const requests = await load(path);
    const metrics = await json(`(async () => {
      const paint = Object.fromEntries(performance.getEntriesByType('paint').map((e) => [e.name, Math.round(e.startTime)]));
      const observe = (type) => new Promise((resolve) => {
        const entries = [];
        const po = new PerformanceObserver((list) => entries.push(...list.getEntries()));
        po.observe({ type, buffered: true });
        setTimeout(() => { po.disconnect(); resolve(entries); }, 100);
      });
      const lcp = await observe('largest-contentful-paint');
      const shifts = await observe('layout-shift');
      const nav = performance.getEntriesByType('navigation')[0];
      return {
        fcp: paint['first-contentful-paint'] ?? null,
        lcp: lcp.length ? Math.round(lcp.at(-1).startTime) : null,
        lcpElement: lcp.length ? (lcp.at(-1).element?.tagName ?? '') + '.' + (lcp.at(-1).element?.className ?? '') : null,
        cls: Math.round(shifts.filter((s) => !s.hadRecentInput).reduce((sum, s) => sum + s.value, 0) * 1000) / 1000,
        domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
        load: Math.round(nav.loadEventEnd),
        blocking: performance.getEntriesByType('resource')
          .filter((e) => e.renderBlockingStatus === 'blocking')
          .map((e) => new URL(e.name).pathname),
      };
    })()`);

    const origin = new URL(server.url).origin;
    const sum = (list) => list.reduce((total, r) => total + r.bytes, 0);
    const byType = (type) => requests.filter((r) => r.type === type);
    const textTypes = new Set(['Document', 'Stylesheet', 'Script', 'Manifest']);
    const gzipTotal = requests.reduce((total, r) => total + (textTypes.has(r.type) ? gzipSize(r.url) : r.bytes), 0);
    const result = {
      requests: requests.length,
      thirdParty: requests.filter((r) => !r.url.startsWith(origin)).map((r) => r.url),
      totalKB: kb(sum(requests)),
      totalGzipKB: kb(gzipTotal),
      byType: Object.fromEntries([...new Set(requests.map((r) => r.type))].map((type) => [type, { count: byType(type).length, kb: kb(sum(byType(type))) }])),
      files: requests.map((r) => ({ path: new URL(r.url).pathname, type: r.type, kb: kb(r.bytes) })),
      ...metrics,
    };
    report.pages[path] = result;

    assert.deepEqual(result.thirdParty, [], 'requisição para terceiros');
    assert.ok(result.totalKB <= BUDGET.totalKB, `peso ${result.totalKB} KB`);
    assert.ok(result.totalGzipKB <= BUDGET.totalGzipKB, `peso com gzip ${result.totalGzipKB} KB`);
    assert.ok(result.requests <= BUDGET.requests, `${result.requests} requisições`);
    assert.ok((result.byType.Font?.kb ?? 0) <= BUDGET.fontsKB, `fontes ${result.byType.Font?.kb} KB`);
    assert.ok((result.byType.Image?.kb ?? 0) <= BUDGET.imagesKB, `imagens ${result.byType.Image?.kb} KB`);
    assert.ok(result.fcp !== null && result.fcp <= BUDGET.fcpMs, `FCP ${result.fcp} ms`);
    assert.ok(result.cls <= BUDGET.cls, `CLS ${result.cls}`);
    // Só CSS e o anti-flash síncrono podem bloquear a pintura.
    assert.deepEqual(result.blocking.filter((p) => !p.endsWith('.css') && !p.endsWith('/theme-init.js')), []);
  });
}

// Custo da bandeira: CPU gasta em 3 s com a animação rodando, comparada com a
// mesma página com reduced-motion (bandeira parada) e com o hero fora da tela.
async function cpuOver(ms) {
  const read = async () => Object.fromEntries((await page.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const a = await read();
  const frames = await page.evaluate(`new Promise((resolve) => {
    let n = 0; const end = performance.now() + ${ms};
    const tick = (t) => { n += 1; if (t < end) requestAnimationFrame(tick); else resolve(n); };
    requestAnimationFrame(tick);
  })`);
  const b = await read();
  const seconds = ms / 1000;
  return {
    fps: Math.round(frames / seconds),
    cpu: Math.round(((b.TaskDuration - a.TaskDuration) / seconds) * 1000) / 1000,
    script: Math.round(((b.ScriptDuration - a.ScriptDuration) / seconds) * 1000) / 1000,
  };
}

test('bandeira: CPU com a animação, parada (reduced-motion) e fora da tela', async () => {
  for (const rate of [1, 4]) {
    await page.send('Emulation.setCPUThrottlingRate', { rate });
    await page.resetMedia();
    await load('/');
    assert.equal(await page.evaluate(`document.querySelector('.hero__flag').dataset.flagState`), 'running');
    const running = await cpuOver(3000);

    await page.evaluate(`window.scrollTo(0, document.documentElement.scrollHeight); true`);
    await wait(200);
    assert.equal(await page.evaluate(`document.querySelector('.hero__flag').dataset.flagState`), 'paused');
    const paused = await cpuOver(3000);

    await page.emulateMedia({ 'prefers-reduced-motion': 'reduce' });
    await load('/');
    assert.equal(await page.evaluate(`document.querySelector('.hero__flag').dataset.flagState`), 'static');
    const still = await cpuOver(3000);

    const canvas = await json(`(() => { const c = document.querySelector('.hero__flag'); return { width: c.width, height: c.height }; })()`);
    report.flag[`cpu${rate}x`] = { running, paused, static: still, canvas };
    // Sem teto absoluto: a medida varia com a carga da máquina. Vale a comparação.
    assert.ok(still.cpu < running.cpu, `${rate}x: parada (${still.cpu}) gasta menos que animando (${running.cpu})`);
    assert.ok(paused.cpu < running.cpu, `${rate}x: pausada (${paused.cpu}) gasta menos que animando (${running.cpu})`);
  }
});
