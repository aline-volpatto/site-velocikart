// Seção Lanchonete (VK-011): conteúdo, ausência de preço e horário, ícone decorativo,
// hierarquia de títulos, sem estouro em 360, 768, 1024 e 1440px, título no estilo da v3 e cores do ícone nos dois temas.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const YELLOW = 'rgb(253, 171, 1)';
const BLACK = 'rgb(0, 0, 0)';
const TRANSPARENT = 'rgba(0, 0, 0, 0)';
let server;
let browser;
let page;

before(async () => {
  server = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
});

afterEach(async () => {
  await page?.resetMedia();
  await page?.setViewport(1280, 800);
});

after(async () => {
  await browser?.close();
  await server?.close();
});

const json = async (expression) => JSON.parse(await page.evaluate(`JSON.stringify(${expression})`));

test('#lanchonete: seção com eyebrow, h2 "Lanchonete" e texto de pastéis e bebidas', async () => {
  await page.goto(`${server.url}/`);
  const info = await json(`(() => {
    const section = document.getElementById('lanchonete');
    const h2 = section.querySelector('h2');
    return {
      hidden: section.hidden,
      isSection: section.matches('section.section'),
      labelledBy: section.getAttribute('aria-labelledby'),
      h2Id: h2?.id,
      h2Text: h2?.textContent.trim(),
      eyebrow: section.querySelector('.eyebrow')?.textContent.trim(),
      text: section.textContent.replace(/\\s+/g, ' ').trim(),
    };
  })()`);
  assert.equal(info.hidden, false);
  assert.equal(info.isSection, true);
  assert.equal(info.h2Text, 'Lanchonete');
  assert.ok(info.h2Id);
  assert.equal(info.labelledBy, info.h2Id);
  assert.equal(info.eyebrow, 'Pit stop');
  assert.match(info.text, /Pastéis e bebidas entre uma bateria e outra\./);
});

test('#lanchonete: sem preço (R$) e sem horário', async () => {
  await page.goto(`${server.url}/`);
  const text = await page.evaluate('document.getElementById("lanchonete").textContent');
  assert.doesNotMatch(text, /R\$/);
  assert.doesNotMatch(text, /\d{1,2}\s*(?:h|:)\s*\d{0,2}/i, 'horário no texto');
  assert.doesNotMatch(text, /horário|aberto|abre|fecha/i);
});

test('#lanchonete: ícone SVG decorativo (aria-hidden, sem foco)', async () => {
  await page.goto(`${server.url}/`);
  const svgs = await json(`[...document.querySelectorAll('#lanchonete svg')].map((svg) => ({
    hidden: svg.getAttribute('aria-hidden'),
    focusable: svg.getAttribute('focusable'),
  }))`);
  assert.equal(svgs.length, 1);
  assert.deepEqual(svgs[0], { hidden: 'true', focusable: 'false' });
});

test('#lanchonete: h2 vem depois do h1, sem pular nível', async () => {
  await page.goto(`${server.url}/`);
  const info = await json(`(() => {
    const h1 = document.querySelector('h1');
    const headings = [...document.querySelectorAll('#lanchonete h1, #lanchonete h2, #lanchonete h3, #lanchonete h4, #lanchonete h5, #lanchonete h6')];
    return {
      levels: headings.map((h) => h.tagName),
      afterH1: Boolean(h1.compareDocumentPosition(headings[0]) & Node.DOCUMENT_POSITION_FOLLOWING),
    };
  })()`);
  assert.deepEqual(info.levels, ['H2']);
  assert.equal(info.afterH1, true);
});

for (const width of [360, 768, 1024, 1440]) test(`#lanchonete: sem estouro horizontal em ${width}px`, async () => {
  await page.setViewport(width, 800);
  await page.goto(`${server.url}/`);
  await page.evaluate('document.fonts.ready.then(() => true)');
  const info = await json(`(() => {
    const section = document.getElementById('lanchonete');
    const outside = [section, ...section.querySelectorAll('*')].filter((el) => {
      const box = el.getBoundingClientRect();
      return box.left < 0 || box.right > document.documentElement.clientWidth;
    }).map((el) => el.tagName + '.' + (el.getAttribute('class') ?? ''));
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      sectionScroll: section.scrollWidth,
      sectionClient: section.clientWidth,
      outside,
    };
  })()`);
  // A página completa tem rolagem vertical: a barra pode ocupar parte da largura.
  assert.ok(info.clientWidth <= width && info.clientWidth >= width - 20, `área útil ${info.clientWidth}px`);
  assert.ok(info.scrollWidth <= info.clientWidth, `página com ${info.scrollWidth}px`);
  assert.ok(info.sectionScroll <= info.sectionClient, `seção com ${info.sectionScroll}px`);
  assert.deepEqual(info.outside, []);
});

const iconColors = `(() => {
  const icon = document.querySelector('#lanchonete .snack__icon');
  const svg = icon.querySelector('svg');
  const style = getComputedStyle(icon);
  return {
    border: style.borderTopColor,
    borderWidth: style.borderTopWidth,
    background: style.backgroundColor,
    icon: getComputedStyle(svg).color,
    stroke: getComputedStyle(svg).stroke,
    radius: style.borderTopLeftRadius,
    width: icon.getBoundingClientRect().width,
  };
})()`;

// Os dois caminhos de tema: data-theme explícito e o fallback do sistema.
for (const mode of ['data-theme', 'prefers-color-scheme']) {
  const setTheme = async (theme) => {
    if (mode === 'data-theme') {
      await page.evaluate(`document.documentElement.dataset.theme = "${theme}"`);
    } else {
      await page.emulateMedia({ 'prefers-color-scheme': theme });
    }
  };
  // O fallback (sem data-theme) só existe com JS desligado: com a VK-005 o
  // theme-init.js sempre aplica data-theme. Por isso o modo do sistema roda sem JS.
  const run = (fn) => async () => {
    const noJs = mode === 'prefers-color-scheme';
    if (noJs) await page.send('Emulation.setScriptExecutionDisabled', { value: true });
    try {
      await fn();
    } finally {
      if (noJs) await page.send('Emulation.setScriptExecutionDisabled', { value: false });
    }
  };

  test(`ícone da lanchonete no Dark (${mode}): contorno e ícone amarelos, sem fundo`, run(async () => {
    await page.goto(`${server.url}/`);
    await page.evaluate('document.documentElement.style.setProperty("--duration-theme", "0s")');
    await setTheme('dark');
    const c = await json(iconColors);
    assert.equal(c.border, YELLOW);
    assert.equal(c.borderWidth, '1px');
    assert.equal(c.icon, YELLOW);
    assert.equal(c.stroke, YELLOW);
    assert.equal(c.background, TRANSPARENT);
    assert.equal(c.radius, '50%');
    assert.equal(c.width, 52);
  }));

  test(`ícone da lanchonete no Light (${mode}): fundo amarelo, contorno e ícone na cor do texto`, run(async () => {
    await page.goto(`${server.url}/`);
    await page.evaluate('document.documentElement.style.setProperty("--duration-theme", "0s")');
    await setTheme('light');
    const c = await json(iconColors);
    const textPrimary = await page.evaluate('getComputedStyle(document.body).color');
    assert.equal(textPrimary, BLACK);
    assert.equal(c.background, YELLOW);
    assert.equal(c.border, textPrimary);
    assert.equal(c.icon, textPrimary);
    assert.equal(c.stroke, textPrimary);
  }));
}

test('#lanchonete: título no estilo da v3 (Goldman 700, 15px, caixa alta)', async () => {
  await page.setViewport(1440, 900);
  await page.goto(`${server.url}/`);
  const info = await json(`(() => {
    const cs = getComputedStyle(document.getElementById('lanchonete-titulo'));
    return { size: cs.fontSize, weight: cs.fontWeight, transform: cs.textTransform, family: cs.fontFamily };
  })()`);
  assert.equal(info.size, '15px');
  assert.equal(info.weight, '700');
  assert.equal(info.transform, 'uppercase');
  assert.match(info.family, /Goldman/);
});
