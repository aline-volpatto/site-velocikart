// Páginas secundárias e ordem do header (VK-014) no Chrome: header e footer em
// privacidade.html e 404.html, tema (clique, persistência e sistema ao vivo),
// sem rolagem horizontal em 4 larguras × 2 temas e ordem de Tab = ordem visual
// do header nas três páginas, no celular e no desktop.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const KEY = 'velocikart-theme';
const SECONDARY = ['/privacidade.html', '/404.html'];
const ALL = ['/', ...SECONDARY];
// A 404 usa caminhos a partir da raiz (VK-017), para funcionar em /a/b/c.
const homeOf = (path) => (path === '/404.html' ? '/index.html' : 'index.html');
const WIDTHS = [360, 768, 1024, 1440];
const LABELS = ['Início', 'Pista', 'Baterias', 'Lanchonete', 'Empresas'];
let server;
let browser;
let page;

before(async () => {
  server = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
  // Sem isso, a aba headless não tem foco e o Tab não percorre a página.
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
});

afterEach(async () => {
  await page.resetMedia();
  await page.setViewport(1440, 900);
  await page.send('Storage.clearDataForOrigin', { origin: server.url, storageTypes: 'local_storage' });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

const json = async (expression) => JSON.parse(await page.evaluate(`JSON.stringify(${expression})`));
const theme = () => page.evaluate('document.documentElement.dataset.theme ?? null');

async function open(path, width = 1440, height = 900) {
  await page.setViewport(width, height);
  await page.goto(`${server.url}${path}`);
}

async function waitUntil(expression, label, timeout = 2_000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await page.evaluate(expression)) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.fail(`não aconteceu a tempo: ${label}`);
}

async function pressTab() {
  const key = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 };
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...key });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
}

// Descrição curta do elemento com foco.
const focused = () =>
  page.evaluate(`(() => {
    const el = document.activeElement;
    return el.dataset.themeValue ? 'tema:' + el.dataset.themeValue : el.className.split(' ')[0] + '|' + (el.getAttribute('href') ?? '');
  })()`);

// Mesma descrição dos focáveis do header, ordenados pela posição na tela
// (de cima para baixo, da esquerda para a direita).
const visualOrder = () =>
  json(`[...document.querySelectorAll('.site-header a[href], .site-header button')]
    .filter((el) => el.getClientRects().length > 0 && !el.matches('.site-header__skip'))
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .sort((a, b) => (Math.abs(a.r.top - b.r.top) > a.r.height / 2 ? a.r.top - b.r.top : a.r.left - b.r.left))
    .map(({ el }) => el.dataset.themeValue ? 'tema:' + el.dataset.themeValue : el.className.split(' ')[0] + '|' + (el.getAttribute('href') ?? ''))`);

async function headerTabOrder(count) {
  const order = [];
  for (let i = 0; i < count; i += 1) {
    await pressTab();
    order.push(await focused());
  }
  return order;
}

// ---------- Header e footer nas páginas secundárias ----------
for (const path of SECONDARY) {
  test(`${path}: header (marca, nav, tema, faixa) e footer visíveis`, async () => {
    await open(path);
    const s = await json(`(() => {
      const visible = (sel) => { const el = document.querySelector(sel); return !!el && el.getClientRects().length > 0; };
      const nav = document.querySelector('.site-header__nav');
      return {
        brand: visible('.site-header__brand'),
        brandHref: document.querySelector('.site-header__brand').getAttribute('href'),
        theme: visible('[data-theme-toggle]'),
        strip: visible('.site-header__flagstrip'),
        footer: visible('.site-footer__inner'),
        credit: visible('.site-footer__credit'),
        labels: [...nav.querySelectorAll('a')].filter((a) => a.getClientRects().length > 0).map((a) => a.textContent.trim()),
        hrefs: [...nav.querySelectorAll('a')].filter((a) => a.getClientRects().length > 0).map((a) => a.getAttribute('href')),
        current: nav.querySelectorAll('[aria-current]').length,
        h1: document.querySelectorAll('h1').length,
      };
    })()`);
    assert.deepEqual(s, {
      brand: true,
      brandHref: homeOf(path),
      theme: true,
      strip: true,
      footer: true,
      credit: true,
      labels: LABELS,
      hrefs: ['inicio', 'pista', 'baterias', 'lanchonete', 'empresas'].map((id) => `${homeOf(path)}#${id}`),
      current: 0,
      h1: 1,
    });
  });

  test(`${path}: o seletor troca e persiste o tema; sem escolha, segue o sistema ao vivo`, async () => {
    await page.emulateMedia({ 'prefers-color-scheme': 'light' });
    await open(path);
    assert.equal(await theme(), 'light');

    // Ao vivo (theme.js): o sistema muda com a página aberta.
    await page.emulateMedia({ 'prefers-color-scheme': 'dark' });
    await waitUntil('document.documentElement.dataset.theme === "dark"', `${path}: sistema → dark`);
    await page.emulateMedia({ 'prefers-color-scheme': 'light' });
    await waitUntil('document.documentElement.dataset.theme === "light"', `${path}: sistema → light`);

    // Escolha manual: troca, grava e vence o sistema depois do reload.
    await page.evaluate(`document.querySelector('[data-theme-value="dark"]').click()`);
    assert.equal(await theme(), 'dark');
    assert.equal(await page.evaluate(`localStorage.getItem(${JSON.stringify(KEY)})`), 'dark');
    assert.equal(await page.evaluate(`document.querySelector('[data-theme-value="dark"]').getAttribute('aria-pressed')`), 'true');
    await open(path);
    assert.equal(await theme(), 'dark');
  });

  test(`${path}: menu mobile abre com os links para index.html e fecha com Esc`, async () => {
    await open(path, 360, 740);
    await page.evaluate(`document.querySelector('.site-header__menu-toggle').click()`);
    const labels = await json(`[...document.querySelectorAll('#menu-principal a')].filter((a) => a.getClientRects().length > 0).map((a) => a.textContent.trim())`);
    assert.deepEqual(labels, LABELS);
    await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    assert.equal(await page.evaluate(`document.querySelector('.site-header__menu-toggle').getAttribute('aria-expanded')`), 'false');
  });

  for (const value of ['dark', 'light']) {
    for (const width of WIDTHS) {
      test(`${path}: sem rolagem horizontal em ${width}px no tema ${value}`, async () => {
        await page.evaluate(`localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(value)})`);
        await open(path, width);
        assert.equal(await theme(), value);
        const r = await json(`(() => {
          const wide = [...document.querySelectorAll('body *')]
            .filter((el) => el.getClientRects().length > 0 && !el.closest('.visually-hidden, .site-header__skip'))
            .filter((el) => { const b = el.getBoundingClientRect(); return b.right > innerWidth + 0.5 || b.left < -0.5; })
            .map((el) => el.className || el.tagName);
          return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, wide };
        })()`);
        assert.deepEqual(r, { overflow: 0, wide: [] });
      });
    }
  }
}

test('/privacidade.html: títulos do texto aprovado e texto longo em --font-body', async () => {
  await open('/privacidade.html');
  const s = await json(`(() => {
    const main = document.querySelector('main');
    const probe = document.createElement('p');
    probe.style.fontFamily = 'var(--font-body)';
    main.append(probe);
    const body = getComputedStyle(probe).fontFamily;
    probe.remove();
    return {
      headings: [...main.querySelectorAll('h1, h2')].map((h) => h.tagName + ': ' + h.textContent.trim()),
      textFont: getComputedStyle(main.querySelector('.legal__text')).fontFamily,
      body,
    };
  })()`);
  assert.deepEqual(s.headings, [
    'H1: Aviso de privacidade',
    'H2: O que o site guarda',
    'H2: Pedido de orçamento',
    'H2: Links para outros serviços',
    'H2: Hospedagem',
    'H2: Seus direitos',
    'H2: Quem é responsável',
  ]);
  assert.equal(s.textFont, s.body);
});

test('/404.html: "Voltar ao início" leva ao index.html', async () => {
  await open('/404.html');
  await page.evaluate(`document.querySelector('main a').click()`);
  await waitUntil('location.pathname === "/index.html" && document.readyState === "complete"', 'navegação para o início');
  assert.equal(await page.evaluate('document.querySelectorAll("#inicio").length'), 1);
});

test('/: o aviso do formulário tem link para privacidade.html, na mesma aba', async () => {
  await open('/');
  const link = await json(`(() => {
    const a = document.querySelector('.quote-note a');
    return { href: a.getAttribute('href'), target: a.getAttribute('target'), text: a.textContent.trim() };
  })()`);
  assert.deepEqual(link, { href: 'privacidade.html', target: null, text: 'Leia o aviso de privacidade' });
});

// ---------- Ordem de Tab = ordem visual do header ----------
const brandOf = (path) => (path === '/' ? 'site-header__brand|#inicio' : `site-header__brand|${homeOf(path)}`);
const prefixOf = (path) => (path === '/' ? '' : homeOf(path));
const cases = (widths) => ALL.flatMap((path) => widths.map((width) => [path, width]));

for (const [path, width] of cases([360, 768, 1023])) {
  test(`${path}: abaixo de 1024px (${width}px), Tab segue a ordem visual: skip → marca → lua → sol → Menu → painel`, async () => {
    await open(path, width, 740);
    const brand = brandOf(path);
    assert.deepEqual(await headerTabOrder(5), [
      'site-header__skip|#conteudo',
      brand,
      'tema:dark',
      'tema:light',
      'site-header__menu-toggle|',
    ]);
    assert.deepEqual(await visualOrder(), [brand, 'tema:dark', 'tema:light', 'site-header__menu-toggle|']);

    // Aberto, o próximo Tab entra no painel, que aparece abaixo do botão.
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    assert.equal(await page.evaluate(`document.querySelector('.site-header__menu-toggle').getAttribute('aria-expanded')`), 'true');
    assert.equal((await headerTabOrder(1))[0], `site-header__link|${prefixOf(path)}#inicio`);
  });
}

for (const [path, width] of cases([1024, 1440])) {
  test(`${path}: no desktop (${width}px), Tab segue a ordem visual: skip → marca → links → lua → sol`, async () => {
    await open(path, width);
    const links = ['inicio', 'pista', 'baterias', 'lanchonete', 'empresas'].map((id) => `site-header__link|${prefixOf(path)}#${id}`);
    const expected = [brandOf(path), ...links, 'tema:dark', 'tema:light'];
    assert.deepEqual(await headerTabOrder(expected.length + 1), ['site-header__skip|#conteudo', ...expected]);
    assert.deepEqual(await visualOrder(), expected);
  });
}

test('ao cruzar 1024px, a ordem do DOM acompanha a grade sem mudar a posição na tela e sem perder o foco', async () => {
  const ORDER = `[...document.querySelector('.site-header').children]
    .filter((el) => el.matches('.site-header__nav, .site-header__theme')).map((el) => el.matches('nav') ? 'nav' : 'tema').join(',')`;
  const order = () => page.evaluate(ORDER);
  const waitOrder = (expected) => waitUntil(`${ORDER} === ${JSON.stringify(expected)}`, `ordem ${expected}`);
  const themeBox = () => json(`(() => { const r = document.querySelector('.site-header__theme').getBoundingClientRect(); return [r.left, r.top]; })()`);
  const expanded = () => page.evaluate(`document.querySelector('.site-header__menu-toggle').getAttribute('aria-expanded')`);

  // Celular, com o menu aberto no momento de ir para o desktop.
  await open('/', 360, 740);
  assert.equal(await order(), 'tema,nav');
  const mobileBox = await themeBox();
  await page.evaluate(`document.querySelector('.site-header__menu-toggle').click()`);
  assert.equal(await expanded(), 'true');

  await page.setViewport(1440, 900);
  await waitOrder('nav,tema');
  assert.equal(await expanded(), 'false', 'o menu fecha ao cruzar para o desktop');
  const desktopBox = await themeBox();

  // Ida e volta com o foco no seletor.
  await page.evaluate(`document.querySelector('[data-theme-value="light"]').focus()`);
  await page.setViewport(360, 740);
  await waitOrder('tema,nav');
  assert.equal(await focused(), 'tema:light', 'o foco continua no botão');
  assert.deepEqual(await themeBox(), mobileBox, 'posição do seletor no celular');

  await page.setViewport(1440, 900);
  await waitOrder('nav,tema');
  assert.deepEqual(await themeBox(), desktopBox, 'posição do seletor no desktop');
  assert.equal(await focused(), 'tema:light');
});
