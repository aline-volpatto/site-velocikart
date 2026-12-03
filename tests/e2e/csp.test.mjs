// Headers da Netlify no Chrome (VK-017): o servidor de teste aplica o bloco /*
// do _headers e as três páginas precisam funcionar sem nenhuma violação de CSP
// e sem erro no console. Controles provam que a CSP de fato bloqueia script
// inline e atributo style=.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { loadSiteHeaders } from './netlify-headers.mjs';
import { startServer } from './static-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const PAGES = ['/', '/privacidade.html', '/404.html'];
let server;
let plainServer;
let browser;
let page;
let problems = [];

// Registrado antes de qualquer script da página, em todo documento novo.
const RECORD_VIOLATIONS = `
  window.__violations = [];
  document.addEventListener('securitypolicyviolation', (e) => {
    window.__violations.push(e.effectiveDirective + ' ' + (e.blockedURI || 'inline'));
  }, true);`;

before(async () => {
  server = await startServer({ root, headers: loadSiteHeaders(root) });
  plainServer = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
  await page.send('Log.enable');
  await page.addInitScript(RECORD_VIOLATIONS);
  // Erros e avisos do console, exceções e mensagens do navegador (CSP, rede,
  // Permissions-Policy inválida) entram em `problems`.
  page.on('Runtime.consoleAPICalled', ({ type, args }) => {
    if (type === 'error' || type === 'warning') problems.push(`console.${type}: ${args.map((a) => a.value ?? a.description).join(' ')}`);
  });
  page.on('Runtime.exceptionThrown', ({ exceptionDetails }) => {
    problems.push(`exceção: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
  });
  page.on('Log.entryAdded', ({ entry }) => {
    if (entry.level === 'error' || entry.level === 'warning') problems.push(`${entry.source}/${entry.level}: ${entry.text} ${entry.url ?? ''}`);
  });
});

afterEach(async () => {
  problems = [];
  await page.resetMedia();
  await page.send('Emulation.clearDeviceMetricsOverride');
  await page.send('Storage.clearDataForOrigin', { origin: server.url, storageTypes: 'local_storage' });
});

after(async () => {
  await browser?.close();
  await server?.close();
  await plainServer?.close();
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

// Abre, espera fontes e dois quadros, e devolve as violações registradas.
async function openSettled(url) {
  await page.goto(url);
  await page.evaluate('document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))');
  await new Promise((resolve) => setTimeout(resolve, 200));
}

const violations = () => json('window.__violations');

test('o servidor de teste envia os headers do _headers', async () => {
  const response = await fetch(`${server.url}/`);
  const expected = loadSiteHeaders(root);
  for (const [name, value] of Object.entries(expected)) assert.equal(response.headers.get(name), value, name);
  const missing = await fetch(`${server.url}/nao-existe`);
  assert.equal(missing.status, 404);
  assert.equal(missing.headers.get('content-security-policy'), expected['Content-Security-Policy']);
});

for (const path of PAGES) {
  test(`${path}: com a CSP, zero violações, zero erros, fontes, CSS e tema funcionando`, async () => {
    await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
    await openSettled(`${server.url}${path}`);
    const state = await json(`(async () => {
      await Promise.all(['700 16px Goldman', '600 16px Rajdhani'].map((f) => document.fonts.load(f)));
      return {
        fonts: ['700 16px Goldman', '600 16px Rajdhani'].map((f) => document.fonts.check(f)),
        // Folhas de estilo que não carregaram (link.sheet fica null se a CSP bloquear).
        missingStylesheets: [...document.querySelectorAll('link[rel="stylesheet"]')].filter((l) => !l.sheet).map((l) => l.href),
        headerDisplay: getComputedStyle(document.querySelector('.site-header')).display,
        background: getComputedStyle(document.body).backgroundColor,
        theme: document.documentElement.dataset.theme,
        toggleVisible: document.querySelector('[data-theme-toggle]').getClientRects().length > 0,
      };
    })()`);
    assert.deepEqual(state, {
      fonts: [true, true],
      missingStylesheets: [],
      headerDisplay: 'grid',
      background: 'rgb(0, 0, 0)',
      theme: 'dark',
      toggleVisible: true,
    });

    await page.evaluate(`document.querySelector('[data-theme-value="light"]').click()`);
    await waitUntil('getComputedStyle(document.body).backgroundColor === "rgb(255, 255, 255)"', 'tema claro aplicado');
    assert.equal(await page.evaluate('localStorage.getItem("velocikart-theme")'), 'light');

    const manifest = await page.send('Page.getAppManifest');
    assert.deepEqual(manifest.errors, []);
    assert.match(manifest.data ?? '', /"short_name": "Velocikart"/);

    assert.deepEqual(await violations(), []);
    assert.deepEqual(problems, []);
  });
}

test('/: com a CSP, a bandeira desenha e o formulário monta o link do WhatsApp', async () => {
  await page.setViewport(1440, 900);
  await openSettled(`${server.url}/`);
  await waitUntil(`(() => {
    const c = document.querySelector('.hero__flag');
    if (!c.width || !c.height) return false;
    const data = c.getContext('2d').getImageData(Math.floor(c.width / 2), 0, Math.ceil(c.width / 2), c.height).data;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 8) return true;
    return false;
  })()`, 'bandeira desenhada');

  await page.evaluate(`(() => {
    const form = document.querySelector('.quote-form');
    for (const [name, value] of Object.entries({ nome: 'Ana', empresa: 'ACME', whatsapp: '(47) 99722-4651', pilotos: '6', ocasiao: 'Corporativo' })) {
      const field = form.elements.namedItem(name);
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
    document.querySelector('.quote-submit').click();
  })()`);
  assert.equal(await page.evaluate('document.querySelector(".quote .modal").open'), true);
  assert.match(await page.evaluate('document.querySelector(".modal-open").href'), /^https:\/\/wa\.me\/5547997224651\?text=/);
  await page.evaluate('document.querySelector(".modal-back").click()');
  assert.equal(await page.evaluate('document.querySelector(".quote .modal").open'), false);

  assert.deepEqual(await violations(), []);
  assert.deepEqual(problems, []);
});

// ---------- Controles: a CSP bloqueia de verdade ----------
const INJECT = `(() => {
  const script = document.createElement('script');
  script.textContent = 'window.__inlineRan = true';
  document.body.append(script);
  const box = document.createElement('div');
  box.setAttribute('style', 'display: none');
  document.body.append(box);
  return new Promise((r) => setTimeout(() => r({ ran: window.__inlineRan === true, hidden: getComputedStyle(box).display === 'none' }), 100));
})()`;

test('controle: com a CSP, script inline injetado é bloqueado (e style= também)', async () => {
  await openSettled(`${server.url}/`);
  assert.deepEqual(await json(INJECT), { ran: false, hidden: false });
  const seen = await violations();
  assert.ok(seen.includes('script-src-elem inline'), seen.join(' | '));
  assert.ok(seen.includes('style-src-attr inline'), seen.join(' | '));
  // O coletor do console enxerga o bloqueio: prova que "zero erros" nos testes
  // acima não é um coletor surdo.
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.ok(problems.some((p) => /Content Security Policy/i.test(p)), problems.join(' | ') || 'nenhuma mensagem');
});

test('controle: sem os headers, o mesmo script inline roda (o bloqueio vem do _headers)', async () => {
  await openSettled(`${plainServer.url}/`);
  assert.deepEqual(await json(INJECT), { ran: true, hidden: true });
  assert.deepEqual(await violations(), []);
});
