// Seção Baterias (VK-010) no Chrome: bateria confirmada, "Agendar" pelo
// WhatsApp, foco por teclado nos dois temas e larguras de 360 a 1440 px.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';
import { DEFAULT_WHATSAPP_MESSAGE } from '../../assets/js/business.js';
import { buildWhatsAppLink } from '../../assets/js/whatsapp.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const CTA = '#baterias .heats-cta';
const FORBIDDEN = [
  'Bateria individual', 'Entre amigos', 'Grand Prix',
  'Para quem quer sentir a pista', 'Grupo fechado', 'Classificação e corrida',
];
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
  assert.equal(cta.href, buildWhatsAppLink(DEFAULT_WHATSAPP_MESSAGE));
  assert.equal(new URL(cta.href).searchParams.get('text'), DEFAULT_WHATSAPP_MESSAGE);
  assert.equal(cta.target, '_blank');
  assert.deepEqual(cta.rel.split(/\s+/).sort(), ['noopener', 'noreferrer']);
  assert.equal(cta.text.replace(/\s+/g, ' ').trim(), 'Agendar → pelo WhatsApp (abre em nova aba)');
  assert.ok(cta.classes.includes('action-link'));
});

test('seção: eyebrow, h2 e a bateria confirmada (15 min, R$ 85,00 por piloto, até 8 pilotos)', async () => {
  await page.goto(`${server.url}/`);
  const section = JSON.parse(await page.evaluate(`JSON.stringify((() => {
    const s = document.getElementById('baterias');
    const label = document.getElementById(s.getAttribute('aria-labelledby'));
    const items = [...s.querySelectorAll('.heats-item')];
    return {
      label: label?.tagName + ' ' + label?.textContent,
      eyebrow: s.querySelector('.eyebrow')?.textContent,
      items: items.map((li) => li.textContent.replace(/\\s+/g, ' ').trim()),
      minutesBox: items[0] && getComputedStyle(items[0].querySelector('.heats-minutes')).fontFamily,
      text: s.textContent,
      html: s.outerHTML,
    };
  })())`));
  assert.equal(section.label, 'H2 Escolha a sua bateria');
  assert.equal(section.eyebrow, 'Baterias');
  assert.deepEqual(section.items, [
    '15MIN minutos R$ 85,00 por piloto Até 8 pilotos por bateria. Agendar → pelo WhatsApp (abre em nova aba)',
  ]);
  assert.match(section.minutesBox, /Goldman/);
  for (const term of FORBIDDEN) {
    assert.ok(!section.text.includes(term), `termo proibido no texto: ${term}`);
    assert.ok(!section.html.includes(term), `termo proibido no HTML: ${term}`);
  }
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

for (const width of [360, 768, 1024, 1440]) test(`${width} px: sem estouro horizontal e CTA dentro da tela, com alvo de 24 px`, async () => {
  await page.setViewport(width, 800);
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
  assert.ok(box.left >= 0 && box.right <= width, `CTA fora da tela: ${box.left}–${box.right}`);
  assert.ok(box.width >= 24 && box.height >= 24);
});
