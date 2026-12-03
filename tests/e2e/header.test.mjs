// Header da VK-006 no Chrome: skip link, logo, navegação, menu mobile,
// seção ativa, foco visível nos dois temas, sem JS e sem rolagem horizontal.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const WIDTHS = [360, 768, 1024, 1440];
const LABELS = ['Início', 'Pista', 'Baterias', 'Lanchonete', 'Empresas'];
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
  await page?.resetMedia();
  await page?.setViewport(1440, 900);
});

after(async () => {
  await browser?.close();
  await server?.close();
});

const json = async (expression) => JSON.parse(await page.evaluate(`JSON.stringify(${expression})`));

const KEYS = {
  Tab: { code: 'Tab', windowsVirtualKeyCode: 9 },
  Escape: { code: 'Escape', windowsVirtualKeyCode: 27 },
  Enter: { code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
};

async function press(key, modifiers = 0) {
  const base = { key, modifiers, ...KEYS[key] };
  await page.send('Input.dispatchKeyEvent', { type: base.text ? 'keyDown' : 'rawKeyDown', ...base });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}

// Descrição curta do elemento com foco.
const focused = () =>
  page.evaluate(`(() => {
    const el = document.activeElement;
    return el.className + '|' + (el.getAttribute('href') ?? '');
  })()`);

async function open(width, height = 800) {
  await page.setViewport(width, height);
  await page.goto(`${server.url}/`);
}

const nextFrame = () => page.evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');

test('o 1º Tab mostra o skip link, que leva a #conteudo', async () => {
  await open(1440);
  await press('Tab');
  assert.equal(await focused(), 'site-header__skip|#conteudo');
  const box = await json(`document.activeElement.getBoundingClientRect()`);
  assert.ok(box.top >= 0 && box.left >= 0 && box.height >= 24, `skip link fora da tela: ${JSON.stringify(box)}`);
  assert.equal(await page.evaluate('document.activeElement.textContent.trim()'), 'Pular para o conteúdo');
  await press('Enter');
  assert.equal(await page.evaluate('location.hash'), '#conteudo');
});

test('antes do foco, o skip link fica fora da área visível', async () => {
  await open(1440);
  const bottom = await page.evaluate(`document.querySelector('.site-header__skip').getBoundingClientRect().bottom`);
  assert.ok(bottom <= 0, `skip link visível sem foco (bottom ${bottom})`);
});

test('logo-40 com srcset 2x, sem deformação, link para #inicio', async () => {
  for (const dpr of [1, 2]) {
    await page.setViewport(1440, 900, dpr);
    await page.goto(`${server.url}/`);
    const logo = await json(`(() => {
      const img = document.querySelector('.site-header__logo');
      const box = img.getBoundingClientRect();
      return { src: img.currentSrc, w: box.width, h: box.height, nw: img.naturalWidth, nh: img.naturalHeight,
        alt: img.alt, href: img.closest('a').getAttribute('href') };
    })()`);
    assert.match(logo.src, dpr === 1 ? /logo-40\.png$/ : /logo-40@2x\.png$/);
    assert.equal(logo.h, 40);
    assert.equal(logo.w, 43);
    assert.ok(Math.abs(logo.w / logo.h - logo.nw / logo.nh) < 0.01, 'proporção do logo alterada');
    assert.equal(logo.alt, 'Velocikart — página inicial');
    assert.equal(logo.href, '#inicio');
  }
});

test('nav "Principal" com os cinco links; Avaliações oculta enquanto #avaliacoes estiver oculta', async () => {
  await open(1440);
  const nav = await json(`(() => {
    const nav = document.querySelector('nav.site-header__nav');
    const visible = [...nav.querySelectorAll('a')].filter((a) => a.getClientRects().length > 0);
    return {
      label: nav.getAttribute('aria-label'),
      labels: visible.map((a) => a.textContent.trim()),
      hrefs: visible.map((a) => a.getAttribute('href')),
      reviewsItemHidden: nav.querySelector('a[href="#avaliacoes"]').closest('li').hidden,
      toggle: getComputedStyle(nav.querySelector('.site-header__menu-toggle')).display,
    };
  })()`);
  assert.equal(nav.label, 'Principal');
  assert.deepEqual(nav.labels, LABELS);
  assert.deepEqual(nav.hrefs, ['#inicio', '#pista', '#baterias', '#lanchonete', '#empresas']);
  assert.equal(nav.reviewsItemHidden, true);
  assert.equal(nav.toggle, 'none', 'botão Menu visível no desktop');
});

test('desktop: ordem de foco skip → marca → links, alvos ≥ 24px', async () => {
  await open(1440);
  const order = [];
  for (let i = 0; i < 7; i += 1) {
    await press('Tab');
    order.push(await focused());
  }
  assert.deepEqual(order, [
    'site-header__skip|#conteudo',
    'site-header__brand|#inicio',
    'site-header__link|#inicio',
    'site-header__link|#pista',
    'site-header__link|#baterias',
    'site-header__link|#lanchonete',
    'site-header__link|#empresas',
  ]);
  const small = await json(`[...document.querySelectorAll('.site-header a, .site-header button')]
    .filter((el) => el.getClientRects().length > 0 && !el.matches('.site-header__skip'))
    .map((el) => ({ t: el.textContent.trim(), h: el.getBoundingClientRect().height, w: el.getBoundingClientRect().width }))
    .filter(({ h, w }) => h < 24 || w < 24)`);
  assert.deepEqual(small, []);
});

for (const theme of ['dark', 'light']) {
  test(`foco visível no tema ${theme} (contorno de 2px em --color-focus-ring)`, async () => {
    await open(1440);
    await page.evaluate(`document.documentElement.dataset.theme = "${theme}"`);
    await press('Tab');
    await press('Tab');
    await press('Tab');
    const ring = await json(`(() => {
      const el = document.activeElement;
      const s = getComputedStyle(el);
      const expected = getComputedStyle(document.documentElement).getPropertyValue('--color-focus-ring').trim();
      const probe = document.createElement('span');
      probe.style.color = expected;
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return { href: el.getAttribute('href'), focusVisible: el.matches(':focus-visible'),
        style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, expected: color };
    })()`);
    assert.equal(ring.href, '#inicio');
    assert.equal(ring.focusVisible, true);
    assert.equal(ring.style, 'solid');
    assert.equal(ring.width, '2px');
    assert.equal(ring.color, ring.expected);
  });
}

test('mobile 360: menu fechado, abre completo, Esc fecha e devolve o foco ao botão', async () => {
  await open(360, 740);
  const toggle = `document.querySelector('.site-header__menu-toggle')`;
  const state = () => json(`(() => {
    const btn = ${toggle};
    const menu = document.getElementById(btn.getAttribute('aria-controls'));
    const links = [...menu.querySelectorAll('a')].filter((a) => a.getClientRects().length > 0);
    return {
      expanded: btn.getAttribute('aria-expanded'),
      btnDisplay: getComputedStyle(btn).display,
      menuDisplay: getComputedStyle(menu).display,
      labels: links.map((a) => a.textContent.trim()),
      inView: links.every((a) => { const r = a.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height >= 24; }),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  })()`);

  let s = await state();
  assert.equal(s.btnDisplay, 'inline-flex');
  assert.equal(s.expanded, 'false');
  assert.equal(s.menuDisplay, 'none');

  // Teclado: skip → marca → tema (lua, sol) → botão; Enter abre. A ordem completa
  // nas três páginas fica em pages.test.mjs (VK-014).
  for (let i = 0; i < 5; i += 1) await press('Tab');
  assert.equal(await focused(), 'site-header__menu-toggle|');
  await press('Enter');
  s = await state();
  assert.equal(s.expanded, 'true');
  assert.deepEqual(s.labels, LABELS);
  assert.equal(s.inView, true);
  assert.equal(s.overflow, 0);

  // Tab entra no menu; Esc fecha e devolve o foco ao botão.
  await press('Tab');
  assert.equal(await focused(), 'site-header__link|#inicio');
  await press('Escape');
  s = await state();
  assert.equal(s.expanded, 'false');
  assert.equal(s.menuDisplay, 'none');
  assert.equal(await focused(), 'site-header__menu-toggle|');

  // Escolher um destino fecha o menu.
  await page.evaluate(`${toggle}.click()`);
  await page.evaluate(`document.querySelector('.site-header__menu a[href="#pista"]').click()`);
  assert.equal((await state()).expanded, 'false');

  // Clique fora fecha o menu.
  await page.evaluate(`${toggle}.click()`);
  await page.evaluate(`document.querySelector('main').click()`);
  assert.equal((await state()).expanded, 'false');
});

test('menu mobile: o foco saindo do menu por Tab fecha o painel', async () => {
  await open(360, 740);
  await page.evaluate(`document.querySelector('.site-header__menu-toggle').focus()`);
  await press('Enter');
  for (let i = 0; i < LABELS.length + 1; i += 1) await press('Tab');
  // O foco vai para o 1º focável depois do nav, seja ele qual for (hoje, o seletor de
  // tema da VK-005), e o painel fecha.
  const s = await json(`(() => {
    const nav = document.querySelector('.site-header__nav');
    const focusables = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => !el.disabled && el.getClientRects().length > 0);
    const next = focusables.find((el) => !nav.contains(el) && (nav.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
    return {
      isNext: document.activeElement === next,
      expanded: document.querySelector('.site-header__menu-toggle').getAttribute('aria-expanded'),
      menuDisplay: getComputedStyle(document.getElementById('menu-principal')).display,
    };
  })()`);
  assert.deepEqual(s, { isNext: true, expanded: 'false', menuDisplay: 'none' });
});

// Painel aberto nos dois temas: fundo opaco e links nas cores dos tokens do tema.
for (const theme of ['dark', 'light']) {
  test(`menu mobile aberto no tema ${theme}: painel opaco e links legíveis`, async () => {
    await open(360, 740);
    await page.evaluate(`document.documentElement.dataset.theme = ${JSON.stringify(theme)}`);
    await page.evaluate(`document.querySelector('.site-header__menu-toggle').click()`);
    const s = await json(`(() => {
      const menu = document.querySelector('.site-header__menu');
      const probe = document.createElement('span');
      document.body.append(probe);
      const token = (name) => { probe.style.color = 'var(' + name + ')'; return getComputedStyle(probe).color; };
      const out = {
        bg: getComputedStyle(menu).backgroundColor,
        links: [...menu.querySelectorAll('a')].filter((a) => a.getClientRects().length)
          .map((a) => ({ color: getComputedStyle(a).color, current: a.hasAttribute('aria-current') })),
        primary: token('--color-text-primary'),
        secondary: token('--color-text-secondary'),
      };
      probe.remove();
      return out;
    })()`);
    assert.doesNotMatch(s.bg, /rgba\(.*, 0\)|transparent/, `${theme}: painel transparente (${s.bg})`);
    assert.equal(s.links.length, LABELS.length);
    for (const link of s.links) {
      assert.equal(link.color, link.current ? s.primary : s.secondary, `${theme}: cor do link`);
    }
  });
}

for (const width of WIDTHS) {
  test(`${width}px: sem rolagem horizontal, header numa só linha de grade`, async () => {
    await open(width);
    const r = await json(`(() => {
      const brand = document.querySelector('.site-header__brand').getBoundingClientRect();
      const nav = document.querySelector('.site-header__nav').getBoundingClientRect();
      return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        brandTop: brand.top, navTop: nav.top, navBottom: nav.bottom, brandBottom: brand.bottom };
    })()`);
    assert.equal(r.overflow, 0);
    // Marca e navegação na mesma faixa vertical.
    assert.ok(r.navTop < r.brandBottom && r.brandTop < r.navBottom, JSON.stringify(r));
  });
}

test('seção ativa com aria-current acompanha a rolagem', async () => {
  await open(1440, 800);
  const current = () => page.evaluate(`[...document.querySelectorAll('.site-header__menu a[aria-current]')].map((a) => a.getAttribute('href')).join(',')`);
  assert.equal(await current(), '#inicio');
  // As seções ainda são placeholders: dá altura a elas para simular o conteúdo.
  await page.evaluate(`document.querySelectorAll('main > section').forEach((s) => { s.style.minHeight = '900px'; }); true`);
  await page.evaluate(`window.scrollTo(0, document.getElementById('baterias').offsetTop); true`);
  await nextFrame();
  assert.equal(await current(), '#baterias');
  await page.evaluate(`window.scrollTo(0, document.documentElement.scrollHeight); true`);
  await nextFrame();
  assert.equal(await current(), '#empresas');
  await page.evaluate(`window.scrollTo(0, 0); true`);
  await nextFrame();
  assert.equal(await current(), '#inicio');
});

test('sem JS: botão Menu oculto e os links continuam visíveis, sem rolagem horizontal', async () => {
  await page.send('Emulation.setScriptExecutionDisabled', { value: true });
  try {
    for (const width of [360, 1440]) {
      await open(width);
      const r = await json(`(() => {
        const nav = document.querySelector('.site-header__nav');
        const visible = [...nav.querySelectorAll('a')].filter((a) => {
          const box = a.getBoundingClientRect();
          return a.getClientRects().length > 0 && box.left >= 0 && box.right <= innerWidth;
        });
        return {
          toggle: getComputedStyle(nav.querySelector('.site-header__menu-toggle')).display,
          labels: visible.map((a) => a.textContent.trim()),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      })()`);
      assert.equal(r.toggle, 'none', `${width}px`);
      assert.deepEqual(r.labels, LABELS, `${width}px`);
      assert.equal(r.overflow, 0, `${width}px`);
    }
  } finally {
    await page.send('Emulation.setScriptExecutionDisabled', { value: false });
  }
});
