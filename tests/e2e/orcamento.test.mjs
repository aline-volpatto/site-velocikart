// Formulário de orçamento (VK-012) no Chrome: fluxo inválido → válido, modal
// com o href exato, teclado e Esc, envio duplo, injeção de HTML, storage e
// rede, 360px, os dois temas e a página sem JavaScript.
// O "Abrir" nunca navega de verdade: um ouvinte de teste cancela o clique.
import { after, afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';
import { buildQuoteLink, buildQuoteMessage } from '../../assets/js/quote.js';
import { validateQuote } from '../../assets/js/validators.js';
import { buildWhatsAppLink } from '../../assets/js/whatsapp.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
let server;
let browser;
let page;

before(async () => {
  server = await startServer({ root });
  browser = await launchBrowser();
  page = await browser.newPage();
});

beforeEach(async () => {
  await page.send('Emulation.clearDeviceMetricsOverride');
  await page.goto(`${server.url}/`);
});

afterEach(() => page?.resetMedia());

after(async () => {
  await browser?.close();
  await server?.close();
});

const js = (value) => JSON.stringify(value);
const evaluate = (expression) => page.evaluate(expression);
const pause = (ms = 50) => evaluate(`new Promise((r) => setTimeout(r, ${ms}))`);

// Preenche como se fosse digitação: valor + evento input.
async function fill(values) {
  await evaluate(`(() => {
    const form = document.querySelector('.quote-form');
    for (const [name, value] of Object.entries(${js(values)})) {
      const field = form.elements.namedItem(name);
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
  })()`);
}

const KEYS = {
  Tab: { code: 'Tab', windowsVirtualKeyCode: 9 },
  Enter: { code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
  Escape: { code: 'Escape', windowsVirtualKeyCode: 27 },
};

async function press(key, { shift = false } = {}) {
  const base = { key, ...KEYS[key], modifiers: shift ? 8 : 0 };
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...base });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base, text: undefined });
}

const typeText = (text) => page.send('Input.insertText', { text });
const activeId = () => evaluate('document.activeElement.id || document.activeElement.className');
const state = () => evaluate('document.querySelector(".quote-form").dataset.state');
const dialogOpen = () => evaluate('document.querySelector(".quote .modal").open');

// Cancela a navegação do "Abrir" (sem rede no teste), sem impedir os ouvintes da página.
const blockNavigation = () => evaluate(`document.addEventListener('click', (e) => {
  if (e.target.closest('.modal-open')) e.preventDefault();
}, true)`);

const VALID = {
  nome: 'Ana Souza',
  empresa: 'P&G #1 ? 100%',
  whatsapp: '(47) 99722-4651',
  pilotos: '6',
  data: '',
  ocasiao: 'Corporativo',
  mensagem: 'Somos 12 🏁\nAté logo',
};

const expectedLink = (raw) => {
  const { valid, values } = validateQuote(raw, '2000-01-01');
  assert.ok(valid);
  return { link: buildQuoteLink(values), message: buildQuoteMessage(values) };
};

test('com JavaScript: formulário visível, fallback oculto e data mínima = hoje', async () => {
  const info = JSON.parse(await evaluate(`JSON.stringify({
    formHidden: document.querySelector('.quote-form').hidden,
    fallback: getComputedStyle(document.querySelector('.quote-fallback')).display,
    min: document.getElementById('quote-data').min,
    novalidate: document.querySelector('.quote-form').noValidate,
    state: document.querySelector('.quote-form').dataset.state,
    labels: [...document.querySelectorAll('.quote-form input, .quote-form select, .quote-form textarea')]
      .map((el) => [el.name, el.labels.length, el.autocomplete]),
  })`));
  assert.equal(info.formHidden, false);
  assert.equal(info.fallback, 'none');
  assert.match(info.min, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(info.novalidate, true);
  assert.equal(info.state, 'idle');
  assert.deepEqual(info.labels.map(([name, labels]) => [name, labels]), [
    ['nome', 1], ['empresa', 1], ['whatsapp', 1], ['pilotos', 1], ['data', 1], ['ocasiao', 1], ['mensagem', 1],
  ]);
  assert.deepEqual(Object.fromEntries(info.labels.map(([name, , ac]) => [name, ac])), {
    nome: 'name', empresa: 'organization', whatsapp: 'tel', pilotos: 'off', data: 'off', ocasiao: 'off', mensagem: 'off',
  });
});

test('inválido: erros por campo, resumo role=alert, foco no 1º erro e dados preservados; depois válido abre o modal com o href exato', async () => {
  await fill({ ...VALID, whatsapp: '(47) 9', pilotos: '0', data: '2020-01-01' });
  await evaluate('document.querySelector(".quote-submit").click()');

  assert.equal(await state(), 'error');
  assert.equal(await activeId(), 'quote-whatsapp');
  assert.equal(await dialogOpen(), false);
  const errors = JSON.parse(await evaluate(`JSON.stringify([...document.querySelectorAll('.quote-input')].map((el) => ({
    name: el.name,
    value: el.value,
    invalid: el.getAttribute('aria-invalid'),
    describedby: el.getAttribute('aria-describedby'),
    message: el.getAttribute('aria-describedby') ? document.getElementById(el.getAttribute('aria-describedby')).textContent : null,
  })))`));
  const byName = Object.fromEntries(errors.map((e) => [e.name, e]));
  for (const name of ['whatsapp', 'pilotos', 'data']) {
    assert.equal(byName[name].invalid, 'true', name);
    assert.equal(byName[name].describedby, `quote-${name}-erro`);
    assert.match(byName[name].message, /^✕Erro: /, name);
  }
  for (const name of ['nome', 'empresa', 'ocasiao', 'mensagem']) {
    assert.equal(byName[name].invalid, null, name);
    assert.equal(byName[name].describedby, null, name);
  }
  // Nada foi apagado.
  assert.equal(byName.nome.value, VALID.nome);
  assert.equal(byName.empresa.value, VALID.empresa);
  assert.equal(byName.mensagem.value, VALID.mensagem);
  assert.equal(byName.whatsapp.value, '(47) 9');

  const summary = JSON.parse(await evaluate(`JSON.stringify((() => {
    const s = document.querySelector('.quote-summary');
    return { role: s.getAttribute('role'), title: s.querySelector('p').textContent, items: [...s.querySelectorAll('li')].map((li) => li.textContent) };
  })())`));
  assert.equal(summary.role, 'alert');
  assert.equal(summary.title, '✕Erro: confira 3 campos.');
  assert.equal(summary.items.length, 3);
  assert.match(summary.items[0], /^WhatsApp: /);

  // Link do resumo leva o foco ao campo.
  await evaluate('document.querySelector(".quote-summary a[data-field=\'pilotos\']").click()');
  assert.equal(await activeId(), 'quote-pilotos');

  // Corrigir um campo tira o erro dele na hora; o resumo (alerta) só muda no próximo envio.
  await fill({ pilotos: '6' });
  assert.equal(await evaluate('document.getElementById("quote-pilotos").hasAttribute("aria-invalid")'), false);
  assert.equal(await evaluate('document.querySelectorAll(".quote-summary li").length'), 3);
  // A região de status continua na árvore de acessibilidade mesmo vazia.
  assert.notEqual(await evaluate('getComputedStyle(document.querySelector(".quote-status")).display'), 'none');

  await fill({ whatsapp: VALID.whatsapp, data: '' });
  await evaluate('document.querySelector(".quote-submit").click()');
  assert.equal(await dialogOpen(), true);
  assert.equal(await state(), 'loading');
  assert.equal(await evaluate('document.querySelector(".quote-summary").childElementCount'), 0);

  const { link, message } = expectedLink(VALID);
  const href = await evaluate('document.querySelector(".modal-open").href');
  assert.equal(href, link);
  assert.equal(new URL(href).searchParams.get('text'), message);
  assert.equal(await evaluate('document.querySelector(".modal-open").getAttribute("href")'), link, 'href definido por propriedade');
  assert.equal(await evaluate('document.querySelector(".modal-open").rel'), 'noopener noreferrer');
  assert.equal(await evaluate('document.querySelector(".modal-open").target'), '_blank');
  assert.equal(await evaluate('document.querySelector("#quote-modal-title").textContent'), 'Vamos para o WhatsApp?');

  await blockNavigation();
  await evaluate('document.querySelector(".modal-open").click()');
  await pause();
  assert.equal(await dialogOpen(), false);
  assert.equal(await state(), 'success');
  assert.equal(await evaluate('document.querySelector(".quote-status").getAttribute("role")'), 'status');
  assert.equal(await evaluate('document.querySelector(".quote-status").textContent'), 'Pronto: sua mensagem está pronta no WhatsApp.');
  assert.equal(await activeId(), 'btn btn--primary quote-submit');
  assert.equal(await evaluate('document.querySelector(".quote-submit").hasAttribute("aria-disabled")'), false);
});

test('teclado: Tab entre campos, Enter envia, o foco fica preso no modal, Esc e "Voltar" devolvem o foco ao botão', async () => {
  await evaluate('document.getElementById("quote-nome").focus()');
  await typeText('Ana');
  await press('Tab');
  assert.equal(await activeId(), 'quote-empresa');
  await press('Tab');
  await typeText('47 99722-4651');
  await press('Tab');
  await typeText('8');
  await press('Enter');

  assert.equal(await dialogOpen(), true);
  assert.equal(await activeId(), 'btn btn--primary modal-open', 'foco inicial no "Abrir"');
  const inside = 'document.querySelector(".quote .modal").contains(document.activeElement)';
  for (let i = 0; i < 4; i += 1) {
    await press('Tab');
    assert.equal(await evaluate(inside), true, `Tab ${i + 1} saiu do modal`);
  }
  await press('Tab', { shift: true });
  assert.equal(await evaluate(inside), true, 'Shift+Tab saiu do modal');

  await press('Escape');
  await pause();
  assert.equal(await dialogOpen(), false);
  assert.equal(await state(), 'idle');
  assert.equal(await activeId(), 'btn btn--primary quote-submit');
  assert.equal(await evaluate('document.getElementById("quote-nome").value'), 'Ana');

  // De novo, agora pelo botão: Enter envia; Tab até "Voltar"; Enter fecha.
  await press('Enter');
  assert.equal(await dialogOpen(), true);
  await press('Tab');
  assert.equal(await activeId(), 'btn btn--ghost modal-back');
  await press('Enter');
  await pause();
  assert.equal(await dialogOpen(), false);
  assert.equal(await state(), 'idle');
  assert.equal(await activeId(), 'btn btn--primary quote-submit');
});

test('duplo clique e envio repetido geram um único modal', async () => {
  await fill(VALID);
  await evaluate(`(() => {
    window.__showModalCalls = 0;
    const original = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function () { window.__showModalCalls += 1; return original.call(this); };
  })()`);
  const box = JSON.parse(await evaluate(`JSON.stringify((() => {
    const b = document.querySelector('.quote-submit');
    b.scrollIntoView({ block: 'center' });
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })())`));
  for (const clickCount of [1, 2]) {
    await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount });
    await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount });
  }
  // Envio programático repetido, que ignora o modal por cima do botão.
  await evaluate('(() => { const f = document.querySelector(".quote-form"); f.requestSubmit(); f.requestSubmit(); })()');
  assert.equal(await evaluate('window.__showModalCalls'), 1);
  assert.equal(await evaluate('document.querySelectorAll("dialog[open]").length'), 1);
  assert.equal(await evaluate('document.querySelector(".quote-submit").getAttribute("aria-disabled")'), 'true');
});

test('<script> e HTML digitados viram texto: nenhum nó novo, nenhum código executado', async () => {
  const payload = '<script>window.__pwned=1</script><img src=x onerror="window.__pwned=2"><b>x</b>';
  const count = 'document.getElementsByTagName("*").length';
  const before = await evaluate(count);
  // A página tem outros scripts e imagens (tema, menu, bandeira, logos): compara
  // antes e depois do envio, em vez de esperar só o form.js e nenhuma imagem.
  const snapshot = `JSON.stringify({
    scripts: [...document.scripts].map((s) => s.getAttribute('src')),
    imgs: [...document.images].map((img) => img.getAttribute('src')),
  })`;
  const initial = JSON.parse(await evaluate(snapshot));
  assert.ok(initial.scripts.includes('assets/js/form.js'));

  // Primeiro inválido (o resumo de erros é montado), depois válido (modal).
  await fill({ nome: payload, empresa: payload, whatsapp: payload, pilotos: '5', mensagem: payload });
  await evaluate('document.querySelector(".quote-submit").click()');
  assert.equal(await state(), 'error');
  const summaryText = await evaluate('document.querySelector(".quote-summary").textContent');
  assert.doesNotMatch(summaryText, /script|onerror/);

  await fill({ whatsapp: VALID.whatsapp });
  await evaluate('document.querySelector(".quote-submit").click()');
  assert.equal(await dialogOpen(), true);
  await pause();

  const after = JSON.parse(await evaluate(`JSON.stringify({
    scripts: [...document.scripts].map((s) => s.getAttribute('src')),
    imgs: [...document.images].map((img) => img.getAttribute('src')),
    bold: document.querySelectorAll('.quote b, .modal b').length,
    onerror: document.querySelectorAll('[onerror]').length,
    pwned: window.__pwned ?? null,
    summaryNodes: document.querySelector('.quote-summary').getElementsByTagName('*').length,
  })`));
  assert.deepEqual(after.scripts, initial.scripts);
  assert.deepEqual(after.imgs, initial.imgs);
  assert.equal(after.bold, 0);
  assert.equal(after.onerror, 0);
  assert.equal(after.pwned, null);
  assert.equal(after.summaryNodes, 0);
  assert.equal(await evaluate(count), before);

  const text = new URL(await evaluate('document.querySelector(".modal-open").href')).searchParams.get('text');
  assert.ok(text.includes(`Nome: ${payload}`));
});

test('nada vai para storage, cookie ou rede durante o fluxo completo', async () => {
  // Carrega antes todas as faces da Rajdhani: a 700 só seria pedida quando o
  // resumo de erros (em negrito) aparecesse, e isso não é requisição do formulário.
  await evaluate(`Promise.all(["500", "600", "700"].map((w) => document.fonts.load(w + " 16px Rajdhani"))).then(() => document.fonts.ready).then(() => true)`);
  const resourcesBefore = await evaluate('performance.getEntriesByType("resource").map((e) => e.name)');
  await blockNavigation();

  await fill({ ...VALID, whatsapp: '1' });
  await evaluate('document.querySelector(".quote-submit").click()');
  await fill({ whatsapp: VALID.whatsapp });
  await evaluate('document.querySelector(".quote-submit").click()');
  await evaluate('document.querySelector(".modal-open").click()');
  await pause(100);
  assert.equal(await state(), 'success');

  const storage = JSON.parse(await evaluate(`JSON.stringify({
    local: Object.keys(localStorage),
    session: sessionStorage.length,
    cookie: document.cookie,
  })`));
  assert.deepEqual(storage.local.filter((key) => key !== 'velocikart-theme'), [], 'localStorage só pode ter o tema');
  assert.equal(storage.session, 0);
  assert.equal(storage.cookie, '');

  const resourcesAfter = await evaluate('performance.getEntriesByType("resource").map((e) => e.name)');
  assert.deepEqual(resourcesAfter, resourcesBefore, 'o formulário fez requisição');
  assert.deepEqual(resourcesAfter.filter((url) => !url.startsWith(`${server.url}/`)), []);
});

test('360px: uma coluna, campos com 16px e nenhum estouro horizontal', async () => {
  await page.setViewport(360, 800);
  await page.goto(`${server.url}/`);
  await fill({ nome: '', whatsapp: '9' });
  await evaluate('document.querySelector(".quote-submit").click()');
  const layout = JSON.parse(await evaluate(`JSON.stringify((() => {
    const form = document.querySelector('.quote-form').getBoundingClientRect();
    const fields = [...document.querySelectorAll('.quote-field')].map((f) => f.getBoundingClientRect());
    const tooWide = [...document.querySelectorAll('.quote *')].filter((el) => el.getBoundingClientRect().right > innerWidth + 0.5).map((el) => el.className || el.tagName);
    return {
      scrollWidth: document.documentElement.scrollWidth,
      formWidth: form.width,
      lefts: [...new Set(fields.map((r) => Math.round(r.left)))],
      widths: [...new Set(fields.map((r) => Math.round(r.width)))],
      fontSize: getComputedStyle(document.getElementById('quote-nome')).fontSize,
      tooWide,
    };
  })())`));
  assert.ok(layout.scrollWidth <= 360, `scrollWidth ${layout.scrollWidth}`);
  assert.equal(layout.lefts.length, 1, 'mais de uma coluna');
  assert.deepEqual(layout.widths, [Math.round(layout.formWidth)]);
  assert.equal(layout.fontSize, '16px');
  assert.deepEqual(layout.tooWide, []);

  await evaluate('(() => { const f = document.querySelector(".quote-form"); f.elements.nome.value = "Ana"; f.elements.whatsapp.value = "47999998888"; f.elements.pilotos.value = "3"; f.requestSubmit(); })()');
  const modal = JSON.parse(await evaluate('JSON.stringify(document.querySelector(".quote .modal").getBoundingClientRect())'));
  assert.ok(modal.left >= 0 && modal.right <= 360, `modal fora da tela: ${modal.left}–${modal.right}`);
});

test('a partir de 768px, duas colunas (como na v3)', async () => {
  await page.setViewport(1024, 900);
  await page.goto(`${server.url}/`);
  const tops = JSON.parse(await evaluate(`JSON.stringify(['nome', 'empresa', 'mensagem'].map((n) => Math.round(document.getElementById('quote-' + n).closest('.quote-field').getBoundingClientRect().top)))`));
  assert.equal(tops[0], tops[1], 'nome e empresa na mesma linha');
  assert.ok(tops[2] > tops[0]);
});

for (const [theme, colors] of Object.entries({
  dark: { text: 'rgb(255, 255, 255)', raised: 'rgb(31, 31, 31)', scrim: 'rgba(0, 0, 0, 0.55)', accent: 'rgb(253, 171, 1)' },
  light: { text: 'rgb(0, 0, 0)', raised: 'rgb(255, 255, 255)', scrim: 'rgba(0, 0, 0, 0.25)', accent: 'rgb(0, 0, 0)' },
})) {
  test(`tema ${theme}: erro tracejado na cor do texto (sem vermelho), sucesso com borda sólida e modal com véu`, async () => {
    await evaluate(`document.documentElement.dataset.theme = ${js(theme)}`);
    await fill({ nome: 'Ana', whatsapp: '9', pilotos: '4' });
    await evaluate('document.querySelector(".quote-submit").click()');
    const invalid = JSON.parse(await evaluate(`JSON.stringify((() => {
      const input = getComputedStyle(document.getElementById('quote-whatsapp'));
      const error = getComputedStyle(document.getElementById('quote-whatsapp-erro'));
      const summary = getComputedStyle(document.querySelector('.quote-summary'));
      return {
        style: input.borderBottomStyle, width: input.borderBottomWidth, color: input.borderBottomColor,
        errorColor: error.color, summaryStyle: summary.borderTopStyle, summaryColor: summary.borderTopColor,
      };
    })())`));
    assert.deepEqual(invalid, {
      style: 'dashed', width: '2px', color: colors.text,
      errorColor: colors.text, summaryStyle: 'dashed', summaryColor: colors.text,
    });

    await fill({ whatsapp: VALID.whatsapp });
    await evaluate('document.querySelector(".quote-submit").click()');
    const modal = JSON.parse(await evaluate(`JSON.stringify((() => {
      const dialog = document.querySelector('.quote .modal');
      return {
        bg: getComputedStyle(dialog).backgroundColor,
        color: getComputedStyle(dialog).color,
        backdrop: getComputedStyle(dialog, '::backdrop').backgroundColor,
      };
    })())`));
    assert.deepEqual(modal, { bg: colors.raised, color: colors.text, backdrop: colors.scrim });

    await blockNavigation();
    await evaluate('document.querySelector(".modal-open").click()');
    await pause();
    const success = JSON.parse(await evaluate(`JSON.stringify((() => {
      const s = getComputedStyle(document.querySelector('.quote-status'));
      return { style: s.borderLeftStyle, color: s.borderLeftColor, text: s.color, icon: getComputedStyle(document.querySelector('.quote-status'), '::before').content };
    })())`));
    assert.deepEqual(success, { style: 'solid', color: colors.accent, text: colors.text, icon: '"✓"' });
  });
}

test('sem JavaScript: o formulário fica oculto e aparece o link direto do WhatsApp', async () => {
  await page.send('Emulation.setScriptExecutionDisabled', { value: true });
  try {
    await page.goto(`${server.url}/`);
    const info = JSON.parse(await evaluate(`JSON.stringify({
      form: getComputedStyle(document.querySelector('.quote-form')).display,
      fallback: getComputedStyle(document.querySelector('.quote-fallback')).display,
      href: document.querySelector('.quote-fallback a').href,
      rel: document.querySelector('.quote-fallback a').rel,
    })`));
    assert.equal(info.form, 'none');
    assert.notEqual(info.fallback, 'none');
    assert.equal(info.href, buildWhatsAppLink());
    assert.equal(info.rel, 'noopener noreferrer');
  } finally {
    await page.send('Emulation.setScriptExecutionDisabled', { value: false });
  }
});
