// Footer (VK-007) no Chrome: fundo preto fixo nos dois temas e no fallback,
// links sublinhados com alvo de 24px, foco visível, logo nítido no @2x e
// nenhum estouro em 360, 768, 1024 e 1440 px.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const WIDTHS = [360, 768, 1024, 1440];
const BLACK = 'rgb(0, 0, 0)';
const WHITE = 'rgb(255, 255, 255)';
const YELLOW = 'rgb(253, 171, 1)';
const GREY = 'rgb(179, 179, 179)';

let server;
let browser;
let page;

before(async () => {
  server = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
});

// Cada teste começa sem emulação, independente da ordem.
afterEach(async () => {
  await page?.resetMedia();
  await page?.send('Emulation.clearDeviceMetricsOverride');
});

after(async () => {
  await browser?.close();
  await server?.close();
});

const json = async (expression) => JSON.parse(await page.evaluate(`JSON.stringify(${expression})`));

// Rola até o footer e espera o logo (loading="lazy") terminar de carregar.
const showFooter = () =>
  page.evaluate(`(async () => {
    const img = document.querySelector('.site-footer__logo');
    img.scrollIntoView({ block: 'end' });
    if (!img.complete) await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; });
    return true;
  })()`);

const colors = `(() => {
  const css = (selector, prop) => getComputedStyle(document.querySelector(selector))[prop];
  return {
    bg: css('.site-footer', 'backgroundColor'),
    name: css('.site-footer__name', 'color'),
    line: css('.site-footer__line', 'color'),
    links: [...document.querySelectorAll('.site-footer__link')].map((a) => getComputedStyle(a).color),
  };
})()`;

function assertFooterColors(c, label) {
  assert.equal(c.bg, BLACK, `${label}: fundo`);
  assert.equal(c.name, WHITE, `${label}: nome`);
  assert.equal(c.line, GREY, `${label}: texto secundário`);
  assert.equal(c.links.length, 4, `${label}: links`);
  for (const color of c.links) assert.equal(color, YELLOW, `${label}: link`);
}

for (const theme of ['dark', 'light']) {
  test(`data-theme="${theme}": footer preto com texto branco e links amarelos`, async () => {
    await page.goto(`${server.url}/`);
    await page.evaluate(`document.documentElement.dataset.theme = ${JSON.stringify(theme)}`);
    assertFooterColors(await json(colors), theme);
  });
}

test('sem data-theme e sem JS, o footer fica igual nos dois esquemas do sistema', async () => {
  await page.send('Emulation.setScriptExecutionDisabled', { value: true });
  try {
    for (const scheme of ['dark', 'light']) {
      await page.emulateMedia({ 'prefers-color-scheme': scheme });
      await page.goto(`${server.url}/`);
      // Com o JS da página desligado, o Runtime.evaluate do DevTools continua respondendo.
      assert.equal(await page.evaluate('document.documentElement.hasAttribute("data-theme")'), false);
      assertFooterColors(await json(colors), `fallback ${scheme}`);
    }
  } finally {
    await page.send('Emulation.setScriptExecutionDisabled', { value: false });
  }
});

test('faixa quadriculada amarela de 6px no topo do footer, na largura toda', async () => {
  await page.goto(`${server.url}/`);
  const strip = await json(`(() => {
    const footer = document.querySelector('.site-footer').getBoundingClientRect();
    const el = document.querySelector('.site-footer > .flagstrip');
    const box = el.getBoundingClientRect();
    return { top: box.top - footer.top, height: box.height, width: box.width, footerWidth: footer.width,
             fill: getComputedStyle(el).backgroundColor, hidden: el.getAttribute('aria-hidden') };
  })()`);
  assert.deepEqual(strip, { top: 0, height: 6, width: strip.footerWidth, footerWidth: strip.footerWidth, fill: YELLOW, hidden: 'true' });
});

for (const width of WIDTHS) {
  test(`${width}px: sem estouro horizontal, links sublinhados com alvo ≥ 24px`, async () => {
    await page.setViewport(width, 800);
    await page.goto(`${server.url}/`);
    await showFooter();
    const m = await json(`(() => {
      const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
      const footer = document.querySelector('.site-footer');
      const logo = document.querySelector('.site-footer__logo');
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        footerScroll: footer.scrollWidth, footerClient: footer.clientWidth,
        parts: [...footer.querySelectorAll('.site-footer__inner *')].map((el) => ({ cls: el.className, ...box(el) })),
        links: [...footer.querySelectorAll('.site-footer__link')].map((a) => ({
          text: a.textContent, ...box(a), decoration: getComputedStyle(a).textDecorationLine,
        })),
        logo: { ...box(logo), natural: logo.naturalWidth, complete: logo.complete },
        info: box(document.querySelector('.site-footer__info')),
      };
    })()`);

    assert.ok(m.scrollWidth <= m.clientWidth, `página estoura: ${m.scrollWidth} > ${m.clientWidth}`);
    assert.ok(m.footerScroll <= m.footerClient, `footer estoura: ${m.footerScroll} > ${m.footerClient}`);
    for (const part of m.parts) {
      if (part.width === 0 || part.cls.includes('visually-hidden')) continue;
      assert.ok(part.left >= 0 && part.right <= m.clientWidth + 0.5, `${part.cls || 'elemento'} fora da tela: ${part.left}–${part.right}`);
    }

    for (const link of m.links) {
      assert.match(link.decoration, /underline/, `${link.text}: sem sublinhado`);
      assert.ok(link.height >= 24 && link.width >= 24, `${link.text}: alvo ${link.width}×${link.height}`);
    }

    // Logo na proporção do arquivo (57 × 54), sem distorção.
    assert.equal(m.logo.complete, true);
    assert.ok(m.logo.natural > 0, 'logo não carregou');
    assert.equal(m.logo.width, 57);
    assert.equal(m.logo.height, 54);

    // Mobile: logo em cima do texto; a partir de 768px, lado a lado (v3).
    if (width < 768) assert.ok(m.info.top >= m.logo.bottom, 'no mobile, o texto vem abaixo do logo');
    else assert.ok(m.info.left >= m.logo.right, 'a partir de 768px, o texto fica ao lado do logo');
  });
}

test('tela 2x usa logo-54@2x.png', async () => {
  await page.setViewport(1024, 800, 2);
  await page.goto(`${server.url}/`);
  await showFooter();
  const src = await page.evaluate('document.querySelector(".site-footer__logo").currentSrc');
  assert.ok(src.endsWith('/assets/img/logo-54@2x.png'), src);
});

test('foco visível em amarelo nos links do footer, também no Light', async () => {
  for (const theme of ['dark', 'light']) {
    await page.goto(`${server.url}/`);
    await page.evaluate(`document.documentElement.dataset.theme = ${JSON.stringify(theme)}`);
    const outlines = await json(`[...document.querySelectorAll('.site-footer__link')].map((a) => {
      a.focus();
      const s = getComputedStyle(a);
      return { focused: a.matches(':focus-visible'), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor };
    })`);
    for (const o of outlines) {
      assert.deepEqual(o, { focused: true, style: 'solid', width: '2px', color: YELLOW }, theme);
    }
  }
});

test('links externos: nova aba, noopener noreferrer e aviso para leitor de tela', async () => {
  await page.goto(`${server.url}/`);
  const external = await json(`[...document.querySelectorAll('.site-footer a[href^="http"]')].map((a) => ({
    target: a.target, rel: a.rel, notice: a.querySelector('.visually-hidden:last-child')?.textContent,
  }))`);
  assert.equal(external.length, 5);
  for (const a of external) {
    assert.equal(a.target, '_blank');
    assert.equal(a.rel, 'noopener noreferrer');
    assert.match(a.notice, /abre em nova aba\)$/);
  }
});

for (const width of WIDTHS) {
  test(`${width}px: crédito com ícones visíveis, amarelos e com alvo ≥ 24px`, async () => {
    await page.setViewport(width, 800);
    await page.goto(`${server.url}/`);
    await showFooter();
    const c = await json(`(() => {
      const credit = document.querySelector('.site-footer__credit');
      return {
        text: credit.querySelector('.site-footer__credit-text').textContent,
        right: credit.getBoundingClientRect().right,
        clientWidth: document.documentElement.clientWidth,
        icons: [...credit.querySelectorAll('.site-footer__icon-link')].map((a) => {
          const r = a.getBoundingClientRect();
          const svg = a.querySelector('svg').getBoundingClientRect();
          return { w: r.width, h: r.height, left: r.left, right: r.right, svg: svg.width, color: getComputedStyle(a).color, name: a.textContent };
        }),
      };
    })()`);
    assert.equal(c.text, '© 2026 Aline Volpatto · Desenvolvido por Aline Volpatto');
    assert.ok(c.right <= c.clientWidth + 0.5, `crédito estoura: ${c.right}`);
    assert.equal(c.icons.length, 2);
    for (const icon of c.icons) {
      assert.ok(icon.w >= 24 && icon.h >= 24, `${icon.name}: alvo ${icon.w}×${icon.h}`);
      assert.ok(icon.left >= 0 && icon.right <= c.clientWidth + 0.5, `${icon.name}: fora da tela`);
      assert.equal(icon.svg, 20, `${icon.name}: ícone sem tamanho`);
      assert.equal(icon.color, YELLOW, `${icon.name}: cor`);
    }
  });
}

test('crédito: foco amarelo visível nos ícones, também no Light', async () => {
  await page.goto(`${server.url}/`);
  await page.evaluate('document.documentElement.dataset.theme = "light"');
  const outlines = await json(`[...document.querySelectorAll('.site-footer__icon-link')].map((a) => {
    a.focus();
    const s = getComputedStyle(a);
    return { focused: a.matches(':focus-visible'), style: s.outlineStyle, color: s.outlineColor };
  })`);
  for (const o of outlines) assert.deepEqual(o, { focused: true, style: 'solid', color: YELLOW });
});
