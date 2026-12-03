// Tema Dark/Light (VK-005) no Chrome: sistema, escolha manual persistida,
// teclado, acompanhamento ao vivo, ausência de flash, armazenamento bloqueado,
// contraste do estado ativo, alvo de toque e seletor oculto sem JS.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const KEY = 'velocikart-theme';
let server;
let browser;
let page;
let initScripts = [];

before(async () => {
  server = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
});

// Cada teste começa sem emulação, sem init scripts, com JS ligado e sem escolha salva.
afterEach(async () => {
  for (const id of initScripts) await page.removeInitScript(id);
  initScripts = [];
  await page.send('Emulation.setScriptExecutionDisabled', { value: false });
  await page.send('Emulation.clearDeviceMetricsOverride');
  await page.resetMedia();
  await page.send('Storage.clearDataForOrigin', { origin: server.url, storageTypes: 'local_storage' });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

const addInitScript = async (source) => initScripts.push(await page.addInitScript(source));
const open = (path = '/') => page.goto(`${server.url}${path}`);
const theme = () => page.evaluate('document.documentElement.dataset.theme ?? null');
const stored = () => page.evaluate(`localStorage.getItem(${JSON.stringify(KEY)})`);
const pressed = () => page.evaluate(
  'Object.fromEntries([...document.querySelectorAll("[data-theme-value]")].map((b) => [b.dataset.themeValue, b.getAttribute("aria-pressed")]))',
);
const button = (value) => `document.querySelector('[data-theme-value="${value}"]')`;

async function waitUntil(expression, label, timeout = 2_000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await page.evaluate(expression)) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.fail(`não aconteceu a tempo: ${label}`);
}

// Clique real do mouse no centro do botão.
async function click(value) {
  const { x, y } = await page.evaluate(`(() => {
    const r = ${button(value)}.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
}

const KEYS = {
  Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
  Space: { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' },
};

async function press(value, keyName) {
  await page.evaluate(`${button(value)}.focus()`);
  const key = KEYS[keyName];
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...key });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key, text: undefined });
}

// Contraste WCAG entre duas cores computadas "rgb(r, g, b)".
function contrast(a, b) {
  const lum = (css) => {
    const [r, g, bl] = css.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

for (const system of ['dark', 'light']) {
  test(`sem escolha salva, segue o sistema (${system}) nas três páginas`, async () => {
    await page.emulateMedia({ 'prefers-color-scheme': system });
    for (const path of ['/', '/privacidade.html', '/404.html']) {
      await open(path);
      assert.equal(await theme(), system, path);
      assert.equal(await page.evaluate('document.documentElement.style.colorScheme'), system, path);
      assert.equal(await page.evaluate('getComputedStyle(document.documentElement).colorScheme'), system, path);
    }
    await open('/');
    assert.equal(await page.evaluate('document.querySelector("[data-theme-toggle]").hidden'), false);
    assert.deepEqual(await pressed(), { dark: String(system === 'dark'), light: String(system === 'light') });
    assert.equal(await stored(), null);
  });
}

test('clique troca o tema, persiste e vence o sistema, inclusive após reload', async () => {
  await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
  await open('/');
  assert.equal(await theme(), 'dark');

  await click('light');
  assert.equal(await theme(), 'light');
  assert.equal(await stored(), 'light');
  assert.deepEqual(await pressed(), { dark: 'false', light: 'true' });
  await waitUntil('!document.documentElement.classList.contains("theme-transition")', 'fim da transição');
  assert.equal(await page.evaluate('getComputedStyle(document.body).backgroundColor'), 'rgb(255, 255, 255)');

  await open('/');
  assert.equal(await theme(), 'light', 'a escolha manual vence o sistema escuro após reload');
  assert.deepEqual(await pressed(), { dark: 'false', light: 'true' });

  // Com escolha salva, a mudança do sistema não troca o tema.
  await page.emulateMedia({ 'prefers-color-scheme': 'light' });
  await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(await theme(), 'light');

  // A escolha vale nas outras páginas também.
  await open('/privacidade.html');
  assert.equal(await theme(), 'light');
});

for (const keyName of ['Enter', 'Space']) {
  test(`${keyName} no botão focado troca e persiste o tema`, async () => {
    await page.emulateMedia({ 'prefers-color-scheme': 'light' });
    await open('/');
    await press('dark', keyName);
    await waitUntil('document.documentElement.dataset.theme === "dark"', `${keyName} → dark`);
    assert.equal(await stored(), 'dark');
    assert.deepEqual(await pressed(), { dark: 'true', light: 'false' });
    assert.equal(await page.evaluate(`document.activeElement === ${button('dark')}`), true, 'o foco fica no botão');

    await press('light', keyName);
    await waitUntil('document.documentElement.dataset.theme === "light"', `${keyName} → light`);
    await open('/');
    assert.equal(await theme(), 'light');
  });
}

test('sem escolha salva, a mudança do sistema troca o tema ao vivo', async () => {
  await page.emulateMedia({ 'prefers-color-scheme': 'light' });
  await open('/');
  assert.equal(await theme(), 'light');
  await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
  await waitUntil('document.documentElement.dataset.theme === "dark"', 'sistema → dark');
  assert.deepEqual(await pressed(), { dark: 'true', light: 'false' });
  await page.emulateMedia({ 'prefers-color-scheme': 'light' });
  await waitUntil('document.documentElement.dataset.theme === "light"', 'sistema → light');
  assert.equal(await stored(), null);
});

test('evento storage de outra aba aplica a escolha salva e ignora valor inválido', async () => {
  await page.emulateMedia({ 'prefers-color-scheme': 'light' });
  await open('/');
  assert.equal(await theme(), 'light');
  // Simula outra aba: grava no storage e dispara o evento que o navegador enviaria.
  await page.evaluate(`localStorage.setItem(${JSON.stringify(KEY)}, 'dark');
    window.dispatchEvent(new StorageEvent('storage', { key: ${JSON.stringify(KEY)} }))`);
  await waitUntil('document.documentElement.dataset.theme === "dark"', 'storage → dark');
  assert.deepEqual(await pressed(), { dark: 'true', light: 'false' });
  await page.evaluate(`localStorage.setItem(${JSON.stringify(KEY)}, 'purple');
    window.dispatchEvent(new StorageEvent('storage', { key: ${JSON.stringify(KEY)} }))`);
  await waitUntil('document.documentElement.dataset.theme === "light"', 'valor inválido → sistema');
});

test('sem flash: data-theme já existe quando o <body> é inserido', async () => {
  await addInitScript(`
    window.__themeAtBody = 'body não observado';
    new MutationObserver((records, observer) => {
      if (document.body) {
        window.__themeAtBody = document.documentElement.getAttribute('data-theme');
        observer.disconnect();
      }
    }).observe(document, { childList: true, subtree: true });
  `);
  for (const path of ['/', '/privacidade.html', '/404.html']) {
    await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
    await open(path);
    assert.equal(await page.evaluate('window.__themeAtBody'), 'dark', path);

    await page.evaluate(`localStorage.setItem(${JSON.stringify(KEY)}, 'light')`);
    await open(path);
    assert.equal(await page.evaluate('window.__themeAtBody'), 'light', `${path} com escolha salva`);
    await page.evaluate(`localStorage.removeItem(${JSON.stringify(KEY)})`);
  }
});

test('localStorage lançando exceção: segue o sistema, troca na sessão e não gera erro no console', async () => {
  await addInitScript(`
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('bloqueado', 'SecurityError'); },
    });
  `);
  const errors = [];
  const stopExceptions = page.on('Runtime.exceptionThrown', (p) => errors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  const stopConsole = page.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error' || p.type === 'warning' || p.type === 'assert') errors.push(p.args.map((a) => a.value ?? a.description).join(' '));
  });
  try {
    await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
    await open('/');
    assert.equal(await page.evaluate('(() => { try { localStorage; return false; } catch { return true; } })()'), true, 'o bloqueio está ativo');
    assert.equal(await theme(), 'dark');
    await click('light');
    assert.equal(await theme(), 'light');
    assert.deepEqual(await pressed(), { dark: 'false', light: 'true' });
    // Escolha manual na sessão continua vencendo o sistema.
    await page.emulateMedia({ 'prefers-color-scheme': 'light' });
    await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(await theme(), 'light');
    assert.deepEqual(errors, []);
  } finally {
    stopExceptions();
    stopConsole();
  }
});

test('valor salvo inválido é ignorado e o tema segue o sistema', async () => {
  await open('/');
  for (const invalid of ['purple', 'DARK', '', 'auto']) {
    await page.evaluate(`localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(invalid)})`);
    for (const system of ['dark', 'light']) {
      await page.emulateMedia({ 'prefers-color-scheme': system });
      await open('/');
      assert.equal(await theme(), system, `valor ${JSON.stringify(invalid)}, sistema ${system}`);
    }
  }
});

test('estado ativo com contraste de pelo menos 3:1 nos dois temas', async () => {
  for (const value of ['dark', 'light']) {
    await page.evaluate(`localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(value)})`);
    await open('/');
    const colors = await page.evaluate(`(() => {
      const active = getComputedStyle(${button(value)});
      return {
        page: getComputedStyle(document.body).backgroundColor,
        fill: active.backgroundColor,
        border: active.borderTopColor,
        borderWidth: active.borderTopWidth,
        icon: active.color,
      };
    })()`);
    // Indicador do estado: o preenchimento (Dark) ou o contorno de 1px (Light).
    const indicator = Math.max(contrast(colors.fill, colors.page), colors.border.startsWith('rgba') ? 0 : contrast(colors.border, colors.page));
    assert.ok(indicator >= 3, `${value}: indicador ${indicator.toFixed(2)}:1 (${JSON.stringify(colors)})`);
    assert.ok(contrast(colors.icon, colors.fill) >= 3, `${value}: ícone sobre o amarelo`);
    if (value === 'light') {
      assert.equal(colors.borderWidth, '1px');
      assert.equal(colors.border, await page.evaluate('getComputedStyle(document.body).color'), 'contorno na cor do texto primário');
    }
  }
});

for (const [width, height] of [[360, 740], [768, 1024], [1024, 768], [1440, 900]]) {
  test(`alvo de pelo menos 24×24 e seletor dentro do header em ${width}px`, async () => {
    await page.setViewport(width, height);
    await open('/');
    const boxes = await page.evaluate(`(() => {
      const header = document.querySelector('.site-header').getBoundingClientRect();
      return [...document.querySelectorAll('[data-theme-value]')].map((b) => {
        const r = b.getBoundingClientRect();
        return { w: r.width, h: r.height, inside: r.left >= header.left && r.right <= header.right && r.top >= header.top && r.bottom <= header.bottom };
      });
    })()`);
    for (const box of boxes) {
      assert.ok(box.w >= 24 && box.h >= 24, `${width}px: ${box.w}×${box.h}`);
      assert.ok(box.inside, `${width}px: fora do header`);
    }
  });
}

test('transição de cor só durante a troca; reduced-motion a desliga', async () => {
  await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
  await open('/');
  const duration = 'getComputedStyle(document.body).transitionDuration';
  assert.equal(await page.evaluate(duration), '0s', 'sem transição fora da troca');
  await click('light');
  assert.equal(await page.evaluate('document.documentElement.classList.contains("theme-transition")'), true);
  assert.equal(await page.evaluate(duration), '0.2s');
  await waitUntil('!document.documentElement.classList.contains("theme-transition")', 'classe removida');

  await page.emulateMedia({ 'prefers-color-scheme': 'dark', 'prefers-reduced-motion': 'reduce' });
  await click('dark');
  const reduced = Number.parseFloat(await page.evaluate(duration));
  assert.ok(reduced < 0.001, `com reduced-motion: ${reduced}s`);
});

test('sem JS: seletor oculto e cores pelo fallback do sistema', async () => {
  await page.send('Emulation.setScriptExecutionDisabled', { value: true });
  await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
  await open('/');
  assert.equal(await page.evaluate('document.documentElement.hasAttribute("data-theme")'), false);
  assert.equal(await page.evaluate('getComputedStyle(document.querySelector("[data-theme-toggle]")).display'), 'none');
  assert.equal(await page.evaluate('getComputedStyle(document.body).backgroundColor'), 'rgb(0, 0, 0)');
});

test('harness: goto falha quando o documento responde 404', async () => {
  await assert.rejects(open('/pagina-que-nao-existe'), /HTTP 404/);
});
