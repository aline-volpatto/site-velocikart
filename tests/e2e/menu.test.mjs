// Menu principal (VK-021) no Chrome:
// - ao cruzar o breakpoint para menos de 1024px com o foco num link do nav,
//   o foco vai para o botão Menu (antes, caía no <body>);
// - o menu renderizado é igual nas três páginas (desktop e painel mobile),
//   normalizando só os prefixos `index.html` e `/`.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const PAGES = ['/', '/privacidade.html', '/404.html'];
const LABELS = ['Início', 'Pista', 'Baterias', 'Lanchonete', 'Empresas'];
const HREFS = ['#inicio', '#pista', '#baterias', '#lanchonete', '#empresas'];
let server;
let browser;
let page;

before(async () => {
  server = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
  // Sem isso, a aba headless não tem foco e :focus-visible não casa.
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
});

afterEach(async () => {
  await page?.setViewport(1440, 900);
});

after(async () => {
  await browser?.close();
  await server?.close();
});

const json = async (expression) => JSON.parse(await page.evaluate(`JSON.stringify(${expression})`));
const nextFrames = () => page.evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(true), 50))))');

async function pressTab(modifiers = 0) {
  const key = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers };
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...key });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
}

async function pressEnter() {
  const key = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' };
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...key });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
}

const active = () =>
  json(`(() => {
    const el = document.activeElement;
    return { cls: el.className, href: el.getAttribute('href'), focusVisible: el.matches(':focus-visible'),
      expanded: document.querySelector('.site-header__menu-toggle').getAttribute('aria-expanded') };
  })()`);

// Tab até o link do nav com o href indicado (o skip link e a marca vêm antes).
async function tabTo(href) {
  for (let i = 0; i < 12; i += 1) {
    await pressTab();
    const el = await active();
    if (el.cls === 'site-header__link' && el.href.endsWith(href)) return;
  }
  assert.fail(`o Tab não chegou a ${href}`);
}

for (const path of PAGES) {
  test(`${path}: desktop → mobile com o foco num link do nav leva o foco ao botão Menu`, async () => {
    await page.setViewport(1440, 900);
    await page.goto(`${server.url}${path}`);
    await tabTo('#baterias');
    await page.setViewport(800, 900);
    await nextFrames();
    const el = await active();
    assert.equal(el.cls, 'site-header__menu-toggle', `foco foi para ${el.cls || 'o body'}`);
    assert.equal(el.focusVisible, true, 'foco visível no botão Menu');
    assert.equal(el.expanded, 'false');
  });
}

// Sentido inverso: no desktop o botão Menu some (display: none).
for (const path of PAGES) {
  test(`${path}: mobile → desktop com o foco no botão Menu leva o foco ao 1º link visível`, async () => {
    await page.setViewport(800, 900);
    await page.goto(`${server.url}${path}`);
    for (let i = 0; i < 8 && (await active()).cls !== 'site-header__menu-toggle'; i += 1) await pressTab();
    assert.equal((await active()).cls, 'site-header__menu-toggle', 'o Tab não chegou ao botão Menu');
    await page.setViewport(1440, 900);
    await nextFrames();
    const el = await active();
    assert.equal(el.cls, 'site-header__link', `foco foi para ${el.cls || 'o body'}`);
    assert.ok(el.href.endsWith('#inicio'), `foco em ${el.href}`);
    assert.equal(el.focusVisible, true, 'foco visível no link');
  });
}

test('desktop → mobile sem foco no nav: o foco não é movido', async () => {
  await page.setViewport(1440, 900);
  await page.goto(`${server.url}/`);
  await page.evaluate(`document.querySelector('.hero .btn--ghost').focus(); true`);
  await page.setViewport(800, 900);
  await nextFrames();
  assert.equal(await page.evaluate('document.activeElement.className'), 'btn btn--ghost');
});

test('foco num link do nav e depois clique fora: ao estreitar, o foco não volta ao botão Menu', async () => {
  await page.setViewport(1440, 900);
  await page.goto(`${server.url}/`);
  await tabTo('#pista');
  // Clique de verdade numa área sem controle (o texto do hero): o foco sai do link.
  const point = await json(`(() => { const r = document.querySelector('.hero__sub').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
  assert.equal(await page.evaluate('document.activeElement === document.body'), true, 'o clique tirou o foco do link');
  await page.setViewport(800, 900);
  await nextFrames();
  assert.equal(await page.evaluate('document.activeElement === document.body'), true, 'o foco não deve ir para o botão Menu');
});

test('mobile → desktop com o foco num link do painel: o foco continua no link', async () => {
  await page.setViewport(800, 900);
  await page.goto(`${server.url}/`);
  await page.evaluate(`document.querySelector('.site-header__menu-toggle').focus(); true`);
  await pressEnter();
  await pressTab();
  await pressTab();
  assert.equal((await active()).href, '#pista');
  await page.setViewport(1440, 900);
  await nextFrames();
  const el = await active();
  assert.equal(el.href, '#pista');
  assert.equal(el.expanded, 'false');
});

// O menu renderizado é o mesmo nas três páginas.
const norm = (href) => href.replace(/^(?:\/?index\.html|\/)(?=#|$)/, '');

for (const path of PAGES) {
  test(`${path}: menu renderizado igual ao do index (desktop e painel mobile), Avaliações oculto`, async () => {
    const read = () => json(`(() => {
      const menu = document.getElementById('menu-principal');
      const links = [...menu.querySelectorAll('a')];
      return {
        visible: links.filter((a) => a.getClientRects().length > 0).map((a) => [a.textContent.trim(), a.getAttribute('href')]),
        reviewsHidden: links.find((a) => a.textContent.trim() === 'Avaliações').closest('li').hidden,
      };
    })()`);
    await page.setViewport(1440, 900);
    await page.goto(`${server.url}${path}`);
    const desktop = await read();
    await page.setViewport(360, 740);
    await nextFrames();
    await page.evaluate(`document.querySelector('.site-header__menu-toggle').click(); true`);
    const mobile = await read();
    for (const [label, s] of [['desktop', desktop], ['mobile', mobile]]) {
      assert.deepEqual(s.visible.map(([text]) => text), LABELS, `${path} ${label}: rótulos`);
      assert.deepEqual(s.visible.map(([, href]) => norm(href)), HREFS, `${path} ${label}: destinos`);
      assert.equal(s.reviewsHidden, true, `${path} ${label}: Avaliações oculto`);
    }
  });
}
