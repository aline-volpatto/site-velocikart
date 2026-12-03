// Seção "A pista" (VK-009): hierarquia de títulos, só conteúdo confirmado,
// sem estouro em 360px e leitura nos dois temas (cores computadas).
import { after, afterEach, before, test } from 'node:test';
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
});

// Cada teste começa sem emulação de mídia nem de viewport, independente da ordem.
afterEach(async () => {
  await page?.resetMedia();
  await page?.send('Emulation.clearDeviceMetricsOverride');
});

after(async () => {
  await browser?.close();
  await server?.close();
});

const json = async (expression) => JSON.parse(await page.evaluate(`JSON.stringify(${expression})`));

test('#pista existe, é rotulada pelo h2 e o h2 vem logo depois do h1', async () => {
  await page.goto(`${server.url}/`);
  const info = await json(`(() => {
    const section = document.getElementById('pista');
    const headings = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')];
    const h1 = headings.findIndex((h) => h.tagName === 'H1');
    const next = headings[h1 + 1];
    const h2 = section?.querySelector('h2');
    return {
      exists: Boolean(section),
      labelledBy: section?.getAttribute('aria-labelledby'),
      h2Id: h2?.id,
      h2Text: h2?.textContent.trim(),
      nextTag: next?.tagName,
      nextInPista: Boolean(next && section?.contains(next)),
      headingsInPista: section ? section.querySelectorAll('h1, h2, h3, h4, h5, h6').length : 0,
      eyebrow: section?.querySelector('.eyebrow')?.textContent.trim(),
      lead: section?.querySelector('.lead')?.textContent.trim(),
    };
  })()`);
  assert.equal(info.exists, true);
  assert.equal(info.nextTag, 'H2');
  assert.equal(info.nextInPista, true);
  assert.equal(info.headingsInPista, 1);
  assert.ok(info.h2Id);
  assert.equal(info.labelledBy, info.h2Id);
  assert.equal(info.h2Text, 'Uma pista, coberta');
  assert.equal(info.eyebrow, 'A pista');
  assert.equal(info.lead, 'Kart indoor em pista coberta: dá para correr com chuva ou sol.');
});

test('#pista não traz medidas, potência, número de karts, "praia" nem "tradição"', async () => {
  await page.goto(`${server.url}/`);
  const text = await page.evaluate('document.getElementById("pista").textContent');
  assert.doesNotMatch(text, /\d/, "a seção não pode ter números até a proprietária confirmar os dados");
  assert.doesNotMatch(text, /praia/i);
  assert.doesNotMatch(text, /tradição/i);
});

test('#pista sem estouro horizontal em 360px', async () => {
  await page.setViewport(360, 800);
  await page.goto(`${server.url}/`);
  const box = await json(`(() => {
    const section = document.getElementById('pista');
    const rect = section.getBoundingClientRect();
    const children = [...section.querySelectorAll('*')].map((el) => el.getBoundingClientRect());
    return {
      viewport: document.documentElement.clientWidth,
      docScroll: document.documentElement.scrollWidth,
      sectionScroll: section.scrollWidth,
      sectionClient: section.clientWidth,
      left: rect.left,
      right: rect.right,
      childMaxRight: Math.max(...children.map((r) => r.right)),
      childMinLeft: Math.min(...children.map((r) => r.left)),
    };
  })()`);
  assert.equal(box.viewport, 360);
  assert.ok(box.docScroll <= box.viewport, `documento com ${box.docScroll}px`);
  assert.ok(box.sectionScroll <= box.sectionClient, `seção com ${box.sectionScroll}px`);
  assert.ok(box.left >= 0 && box.right <= box.viewport);
  assert.ok(box.childMinLeft >= 0 && box.childMaxRight <= box.viewport);
});

// Contraste WCAG entre a cor computada do texto e o primeiro fundo opaco dos ancestrais.
const CONTRASTS = `(() => {
  const parse = (c) => c.match(/[\\d.]+/g).map(Number);
  const background = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const [r, g, b, a = 1] = parse(getComputedStyle(node).backgroundColor);
      if (a === 1) return [r, g, b];
    }
    return [255, 255, 255];
  };
  const lum = (rgb) => {
    const [r, g, b] = rgb.map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  return ['.eyebrow', '.section-title', '.lead'].map((sel) => {
    const el = document.querySelector('#pista ' + sel);
    const fg = parse(getComputedStyle(el).color);
    const bg = background(el);
    return { sel, fg, bg, ratio: ratio(fg.slice(0, 3), bg), fgAlpha: fg[3] ?? 1 };
  });
})()`;

for (const theme of ['dark', 'light']) {
  const expectedBg = theme === 'dark' ? [0, 0, 0] : [255, 255, 255];

  test(`#pista legível no tema ${theme} (data-theme)`, async () => {
    await page.goto(`${server.url}/`);
    await page.evaluate(`document.documentElement.dataset.theme = "${theme}"`);
    for (const item of await json(CONTRASTS)) {
      assert.deepEqual(item.bg, expectedBg, item.sel);
      assert.equal(item.fgAlpha, 1, item.sel);
      assert.ok(item.ratio >= 4.5, `${item.sel}: ${item.ratio.toFixed(2)}:1`);
    }
  });

  // O fallback (sem data-theme) só existe com JS desligado: com a VK-005 o
  // theme-init.js sempre aplica data-theme.
  test(`#pista legível no tema ${theme} (fallback prefers-color-scheme, JS desligado)`, async () => {
    await page.send('Emulation.setScriptExecutionDisabled', { value: true });
    try {
      await page.emulateMedia({ 'prefers-color-scheme': theme });
      await page.goto(`${server.url}/`);
      assert.equal(await page.evaluate('document.documentElement.hasAttribute("data-theme")'), false);
      for (const item of await json(CONTRASTS)) {
        assert.deepEqual(item.bg, expectedBg, item.sel);
        assert.ok(item.ratio >= 4.5, `${item.sel}: ${item.ratio.toFixed(2)}:1`);
      }
    } finally {
      await page.send('Emulation.setScriptExecutionDisabled', { value: false });
    }
  });
}
