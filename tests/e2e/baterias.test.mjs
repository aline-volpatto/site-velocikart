// Seção Baterias (VK-010) no Chrome: CTA do WhatsApp, ausência de conteúdo
// inventado, foco por teclado nos dois temas e largura em 360 px.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';
import { HEATS_WHATSAPP_MESSAGE } from '../../assets/js/heats.js';
import { buildWhatsAppLink } from '../../assets/js/whatsapp.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const CTA = '#baterias .heats-cta';
const FORBIDDEN = ['Bateria individual', 'Entre amigos', 'Grand Prix', '15 MIN', 'R$'];
const MAX_TABS = 60;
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
  await page?.send('Emulation.clearDeviceMetricsOverride');
});

after(async () => {
  await browser?.close();
  await server?.close();
});

async function pressTab() {
  const key = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 };
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...key });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
}

// Abre a página e aperta Tab até o foco chegar ao CTA. Devolve quantos Tabs foram usados.
async function tabToCta() {
  await page.goto(`${server.url}/`);
  for (let i = 1; i <= MAX_TABS; i += 1) {
    await pressTab();
    if (await page.evaluate(`document.activeElement === document.querySelector(${JSON.stringify(CTA)})`)) return i;
  }
  return 0;
}

const focusStyle = `JSON.stringify((() => {
  const el = document.activeElement;
  const style = getComputedStyle(el);
  const ring = getComputedStyle(document.documentElement).getPropertyValue('--color-focus-ring').trim();
  const probe = document.createElement('span');
  probe.style.color = ring;
  document.body.append(probe);
  const ringRgb = getComputedStyle(probe).color;
  probe.remove();
  return {
    focusVisible: el.matches(':focus-visible'),
    outlineStyle: style.outlineStyle,
    outlineWidth: parseFloat(style.outlineWidth),
    outlineColor: style.outlineColor,
    ringRgb,
    pageBg: getComputedStyle(document.body).backgroundColor,
  };
})())`;

test('CTA: href é a saída de buildWhatsAppLink, abre em nova aba com rel seguro', async () => {
  await page.goto(`${server.url}/`);
  const cta = JSON.parse(await page.evaluate(`JSON.stringify((() => {
    const a = document.querySelector(${JSON.stringify(CTA)});
    return a && { href: a.getAttribute('href'), target: a.target, rel: a.rel, text: a.textContent, classes: [...a.classList] };
  })())`));
  assert.ok(cta, 'CTA não encontrado');
  assert.equal(cta.href, buildWhatsAppLink(HEATS_WHATSAPP_MESSAGE));
  assert.equal(new URL(cta.href).searchParams.get('text'), HEATS_WHATSAPP_MESSAGE);
  assert.equal(cta.target, '_blank');
  assert.deepEqual(cta.rel.split(/\s+/).sort(), ['noopener', 'noreferrer']);
  assert.match(cta.text, /^Consulte pelo WhatsApp/);
  assert.ok(cta.classes.includes('btn') && cta.classes.includes('btn--primary'));
});

test('seção: eyebrow, h2 rotulando a seção e lead; sem tipos, durações nem valores', async () => {
  await page.goto(`${server.url}/`);
  const section = JSON.parse(await page.evaluate(`JSON.stringify((() => {
    const s = document.getElementById('baterias');
    const label = document.getElementById(s.getAttribute('aria-labelledby'));
    return {
      label: label?.tagName + ' ' + label?.textContent,
      eyebrow: s.querySelector('.eyebrow')?.textContent,
      lead: s.querySelector('.lead')?.textContent,
      text: s.textContent,
      html: s.outerHTML,
    };
  })())`));
  assert.equal(section.label, 'H2 Escolha a sua bateria');
  assert.equal(section.eyebrow, 'Baterias');
  assert.equal(section.lead, 'Tipos, durações e valores: consulte direto pelo WhatsApp.');
  for (const term of FORBIDDEN) {
    assert.ok(!section.text.includes(term), `termo proibido no texto: ${term}`);
    assert.ok(!section.html.includes(term), `termo proibido no HTML: ${term}`);
  }
  assert.doesNotMatch(section.text, /\bmin\b/i);
});

for (const theme of ['dark', 'light']) {
  test(`Tab chega ao CTA com foco visível (tema ${theme})`, async () => {
    await page.emulateMedia({ 'prefers-color-scheme': theme });
    const tabs = await tabToCta();
    assert.ok(tabs > 0, `o foco não chegou ao CTA em ${MAX_TABS} Tabs`);
    await page.evaluate(`document.documentElement.dataset.theme = ${JSON.stringify(theme)}`);
    const focus = JSON.parse(await page.evaluate(focusStyle));
    assert.equal(focus.focusVisible, true);
    assert.notEqual(focus.outlineStyle, 'none');
    assert.ok(focus.outlineWidth >= 2, `contorno de ${focus.outlineWidth}px`);
    assert.equal(focus.outlineColor, focus.ringRgb);
    assert.notEqual(focus.outlineColor, focus.pageBg);
  });
}

test('360 px: sem estouro horizontal e CTA dentro da tela, com alvo de 24 px', async () => {
  await page.setViewport(360, 800);
  await page.goto(`${server.url}/`);
  const box = JSON.parse(await page.evaluate(`JSON.stringify((() => {
    const doc = document.documentElement;
    const section = document.getElementById('baterias');
    const r = document.querySelector(${JSON.stringify(CTA)}).getBoundingClientRect();
    return {
      scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth,
      sectionScroll: section.scrollWidth, sectionClient: section.clientWidth,
      left: r.left, right: r.right, width: r.width, height: r.height,
    };
  })())`));
  assert.ok(box.scrollWidth <= box.clientWidth, `página com ${box.scrollWidth}px em ${box.clientWidth}px`);
  assert.ok(box.sectionScroll <= box.sectionClient, 'a seção estoura a própria largura');
  assert.ok(box.left >= 0 && box.right <= 360, `CTA fora da tela: ${box.left}–${box.right}`);
  assert.ok(box.width >= 24 && box.height >= 24);
});
