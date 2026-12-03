// Hero (VK-008) no Chrome: h1, CTA, posição e DPR do canvas, pausa fora da tela,
// reduced-motion, cor por tema, console limpo e ausência de estouro em 360px.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';
import { buildWhatsAppLink } from '../../assets/js/whatsapp.js';
import { DEFAULT_WHATSAPP_MESSAGE } from '../../assets/js/business.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
let server;
let browser;
let page;

// Antes de qualquer script da página: registra erros e conta as chamadas de
// requestAnimationFrame, para provar que o loop parou de verdade.
const INSTRUMENT = `
  window.__errors = [];
  window.__rafCalls = 0;
  addEventListener('error', (e) => window.__errors.push(String(e.message)));
  addEventListener('unhandledrejection', (e) => window.__errors.push(String(e.reason)));
  const originalError = console.error.bind(console);
  console.error = (...args) => { window.__errors.push(args.map(String).join(' ')); originalError(...args); };
  const originalRaf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => { window.__rafCalls += 1; return originalRaf(callback); };
`;

before(async () => {
  server = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: INSTRUMENT });
});

afterEach(async () => {
  await page?.resetMedia();
  await page?.setViewport(1024, 768, 1);
});

after(async () => {
  await browser?.close();
  await server?.close();
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const json = async (expression) => JSON.parse(await page.evaluate(`JSON.stringify(${expression})`));

async function open({ width = 1024, height = 768, dpr = 1, media = {} } = {}) {
  await page.setViewport(width, height, dpr);
  await page.emulateMedia(media);
  await page.goto(`${server.url}/`);
  await page.evaluate('document.fonts.ready.then(() => true)');
  // Dois quadros: o IntersectionObserver e o primeiro desenho já aconteceram.
  await page.evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
}

// Impressão digital do buffer do canvas (soma ponderada dos bytes).
const CANVAS_HASH = `(() => {
  const c = document.querySelector('.hero__flag');
  const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let hash = 0;
  for (let i = 0; i < data.length; i += 1) hash = (hash * 31 + data[i]) >>> 0;
  return hash;
})()`;

// Média do RGB e maior alfa dos pixels pintados na metade direita do canvas.
const CANVAS_COLOR = `(() => {
  const c = document.querySelector('.hero__flag');
  const x0 = Math.floor(c.width / 2);
  const data = c.getContext('2d').getImageData(x0, 0, c.width - x0, c.height).data;
  let r = 0, g = 0, b = 0, n = 0, maxAlpha = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    r += data[i]; g += data[i + 1]; b += data[i + 2]; n += 1;
    maxAlpha = Math.max(maxAlpha, data[i + 3]);
  }
  return n ? { r: r / n, g: g / n, b: b / n, n, maxAlpha } : { n: 0 };
})()`;

const state = () => page.evaluate('document.querySelector(".hero__flag").dataset.flagState');

test('hero: exatamente um h1, com o texto da issue', async () => {
  await open();
  const h1 = await json('[...document.querySelectorAll("h1")].map((h) => h.textContent.trim())');
  assert.deepEqual(h1, ['Acelere na pista indoor']);
  assert.equal(await page.evaluate('document.querySelector("h1").closest("section").id'), 'inicio');
});

test('hero: CTA "Agendar" com o link do WhatsApp e "Empresas" para #empresas', async () => {
  await open();
  const cta = await json(`(() => {
    const a = document.querySelector('.hero .btn--primary');
    const ghost = document.querySelector('.hero .btn--ghost');
    const box = a.getBoundingClientRect();
    return { href: a.href, target: a.target, rel: a.rel, name: a.textContent.replace(/\\s+/g, ' ').trim(),
      ghost: ghost.getAttribute('href'), height: box.height };
  })()`);
  assert.equal(cta.href, buildWhatsAppLink(DEFAULT_WHATSAPP_MESSAGE));
  assert.equal(cta.target, '_blank');
  assert.deepEqual(cta.rel.split(' ').sort(), ['noopener', 'noreferrer']);
  assert.match(cta.name, /^Agendar/);
  assert.equal(cta.ghost, '#empresas');
  assert.ok(cta.height >= 24, `alvo de ${cta.height}px`);
});

for (const width of [1024, 1440]) {
  test(`canvas na metade direita, decorativo, em ${width}px; texto em até 52%`, async () => {
    await open({ width, height: 900 });
    const box = await json(`(() => {
      const c = document.querySelector('.hero__flag');
      const r = c.getBoundingClientRect();
      const hero = document.querySelector('.hero').getBoundingClientRect();
      const text = document.querySelector('.hero__text').getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, heroTop: hero.top, heroBottom: hero.bottom,
        heroHeight: hero.height, viewport: document.documentElement.clientWidth, textWidth: text.width,
        aria: c.getAttribute('aria-hidden'), pointer: getComputedStyle(c).pointerEvents };
    })()`);
    assert.ok(Math.abs(box.left - box.viewport / 2) <= 1, `left ${box.left}`);
    assert.ok(Math.abs(box.right - box.viewport) <= 1, `right ${box.right}`);
    assert.equal(box.top, box.heroTop);
    assert.equal(box.bottom, box.heroBottom);
    assert.ok(box.heroHeight >= 380);
    assert.ok(box.textWidth <= box.viewport * 0.52 + 1, `texto com ${box.textWidth}px`);
    assert.equal(box.aria, 'true');
    assert.equal(box.pointer, 'none');
  });
}

for (const dpr of [1, 2]) {
  test(`canvas escala pelo DPR ${dpr}`, async () => {
    await open({ dpr });
    const size = await json(`(() => {
      const c = document.querySelector('.hero__flag');
      return { width: c.width, height: c.height, cssWidth: c.clientWidth, cssHeight: c.clientHeight, dpr: devicePixelRatio };
    })()`);
    assert.equal(size.dpr, dpr);
    assert.equal(size.width, Math.round(size.cssWidth * dpr));
    assert.equal(size.height, Math.round(size.cssHeight * dpr));
  });
}

// A emulação do DevTools não dispara resize nem o media query de resolução
// quando só o DPR muda; em movimento, o loop confere o DPR a cada quadro.
test('em movimento, a mudança de DPR com a página aberta redimensiona o buffer', async () => {
  await open({ dpr: 1 });
  await page.setViewport(1024, 768, 2);
  await wait(200);
  const size = await json(`(() => {
    const c = document.querySelector('.hero__flag');
    return { width: c.width, css: c.clientWidth, dpr: devicePixelRatio };
  })()`);
  assert.equal(size.width, Math.round(size.css * 2), JSON.stringify(size));
});

test('em movimento, a bandeira redesenha; o lado do texto fica transparente', async () => {
  await open();
  assert.equal(await state(), 'running');
  const first = await page.evaluate(CANVAS_HASH);
  await wait(300);
  assert.notEqual(await page.evaluate(CANVAS_HASH), first, 'o quadro não mudou');
  // Primeira coluna de pixels (borda voltada ao texto): alfa zero.
  const edge = await page.evaluate(`(() => {
    const c = document.querySelector('.hero__flag');
    const data = c.getContext('2d').getImageData(0, 0, 1, c.height).data;
    let max = 0;
    for (let i = 3; i < data.length; i += 4) max = Math.max(max, data[i]);
    return max;
  })()`);
  assert.equal(edge, 0);
});

test('fora da tela: estado paused, sem requestAnimationFrame e sem redesenho', async () => {
  await open({ height: 600 });
  await page.evaluate(`(() => {
    const spacer = document.createElement('div');
    spacer.style.height = '4000px';
    document.querySelector('main').append(spacer);
    scrollTo(0, 3000);
  })()`);
  await wait(200);
  assert.equal(await state(), 'paused');
  const before = await json('{ raf: window.__rafCalls }');
  const hash = await page.evaluate(CANVAS_HASH);
  await wait(400);
  assert.equal(await page.evaluate('window.__rafCalls'), before.raf, 'o loop continuou pedindo quadros');
  assert.equal(await page.evaluate(CANVAS_HASH), hash);
  // De volta à tela, retoma.
  await page.evaluate('scrollTo(0, 0)');
  await wait(200);
  assert.equal(await state(), 'running');
});

test('aba oculta (visibilitychange): pausa e depois retoma', async () => {
  await open();
  assert.equal(await state(), 'running');
  await page.evaluate(`(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  })()`);
  assert.equal(await state(), 'paused');
  const raf = await page.evaluate('window.__rafCalls');
  await wait(300);
  assert.equal(await page.evaluate('window.__rafCalls'), raf);
  await page.evaluate(`(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  })()`);
  assert.equal(await state(), 'running');
});

test('reduced-motion: estado static, sem loop e quadro igual após 500ms', async () => {
  await open({ media: { 'prefers-reduced-motion': 'reduce' } });
  assert.equal(await state(), 'static');
  const color = await json(CANVAS_COLOR);
  assert.ok(color.n > 0, 'o quadro estático não foi desenhado');
  const hash = await page.evaluate(CANVAS_HASH);
  const raf = await page.evaluate('window.__rafCalls');
  await wait(500);
  assert.equal(await page.evaluate(CANVAS_HASH), hash);
  assert.equal(await page.evaluate('window.__rafCalls'), raf);
});

test('reduced-motion ao vivo: para e volta a animar quando a preferência muda', async () => {
  await open();
  assert.equal(await state(), 'running');
  await page.emulateMedia({ 'prefers-reduced-motion': 'reduce' });
  await wait(100);
  assert.equal(await state(), 'static');
  await page.emulateMedia({ 'prefers-reduced-motion': 'no-preference' });
  await wait(100);
  assert.equal(await state(), 'running');
});

test('modo estático redesenha no resize', async () => {
  await open({ media: { 'prefers-reduced-motion': 'reduce' } });
  await page.setViewport(1440, 900, 1);
  await wait(200);
  const result = await json(`(() => {
    const c = document.querySelector('.hero__flag');
    return { width: c.width, css: c.clientWidth, state: c.dataset.flagState };
  })()`);
  assert.equal(result.state, 'static');
  assert.equal(result.width, Math.round(result.css));
  assert.ok((await json(CANVAS_COLOR)).n > 0, 'canvas vazio depois do resize');
});

test('a cor da bandeira segue data-theme (branco no Dark, preto no Light) e o sistema', async () => {
  await open({ media: { 'prefers-reduced-motion': 'reduce', 'prefers-color-scheme': 'dark' } });
  const system = await json(CANVAS_COLOR);
  assert.ok(system.r > 200, `fallback Dark: ${JSON.stringify(system)}`);

  await page.evaluate('document.documentElement.dataset.theme = "light"');
  await wait(50);
  const light = await json(CANVAS_COLOR);
  assert.ok(light.n > 0 && light.r < 40 && light.g < 40 && light.b < 40, `Light: ${JSON.stringify(light)}`);
  // Opacidade máxima perto de --flag-alpha (0,08 no Light).
  assert.ok(light.maxAlpha <= Math.ceil(0.08 * 255) + 1, `alfa ${light.maxAlpha}`);

  await page.evaluate('document.documentElement.dataset.theme = "dark"');
  await wait(50);
  const dark = await json(CANVAS_COLOR);
  assert.ok(dark.r > 200 && dark.g > 200 && dark.b > 200, `Dark: ${JSON.stringify(dark)}`);
  assert.ok(dark.maxAlpha <= Math.ceil(0.1 * 255) + 1, `alfa ${dark.maxAlpha}`);

  // Sem data-theme, acompanha a troca de esquema do sistema.
  await page.evaluate('delete document.documentElement.dataset.theme');
  await page.emulateMedia({ 'prefers-reduced-motion': 'reduce', 'prefers-color-scheme': 'light' });
  await wait(100);
  const followed = await json(CANVAS_COLOR);
  assert.ok(followed.r < 40, `sistema Light: ${JSON.stringify(followed)}`);
});

test('destaque do h1: amarelo no Dark, faixa sob o texto no Light', async () => {
  await open();
  await page.evaluate('document.documentElement.dataset.theme = "dark"');
  const dark = await json('(() => { const s = getComputedStyle(document.querySelector(".hero__title em")); return { color: s.color, shadow: s.boxShadow, style: s.fontStyle }; })()');
  assert.equal(dark.color, 'rgb(253, 171, 1)');
  assert.equal(dark.style, 'normal');
  await page.evaluate('document.documentElement.dataset.theme = "light"');
  const light = await json('(() => { const s = getComputedStyle(document.querySelector(".hero__title em")); return { color: s.color, shadow: s.boxShadow }; })()');
  assert.equal(light.color, 'rgb(0, 0, 0)');
  assert.match(light.shadow, /rgb\(253, 171, 1\).*inset/);
});

test('sem erro no console', async () => {
  await open();
  await wait(300);
  assert.deepEqual(await json('window.__errors'), []);
});

test('360px: sem estouro horizontal, texto em 100% e canvas atrás, na metade direita', async () => {
  await open({ width: 360, height: 740 });
  const layout = await json(`(() => {
    const root = document.documentElement;
    const c = document.querySelector('.hero__flag').getBoundingClientRect();
    const hero = document.querySelector('.hero');
    const text = document.querySelector('.hero__text').getBoundingClientRect();
    const style = getComputedStyle(hero);
    const inner = hero.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    return { scroll: root.scrollWidth, client: root.clientWidth, left: c.left, right: c.right, text: text.width, inner,
      state: document.querySelector('.hero__flag').dataset.flagState };
  })()`);
  assert.ok(layout.scroll <= layout.client, `estouro: ${layout.scroll} > ${layout.client}`);
  assert.ok(Math.abs(layout.left - layout.client / 2) <= 1);
  assert.ok(Math.abs(layout.right - layout.client) <= 1);
  assert.ok(Math.abs(layout.text - layout.inner) <= 1, `texto ${layout.text} de ${layout.inner}`);
  assert.equal(layout.state, 'running');
});
