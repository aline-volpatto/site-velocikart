// Auditoria de acessibilidade (VK-021, meta WCAG 2.2 AA) no Chrome.
// Três páginas × 360/768/1024/1440 px × Dark/Light: contraste de todo texto
// visível, percurso completo de Tab (alcance, ordem, armadilha, foco visível
// com 3:1 e não encoberto), alvos de 24×24 e rolagem horizontal. Depois, os
// estados: menu aberto, hover, seletor de tema, formulário com erro, modal,
// sucesso; estrutura (árvore de acessibilidade), reflow a 320 px, zoom de
// texto, espaçamento de texto (1.4.12) e reduced-motion.
//
// As medições ficam em tests/e2e/__output__/auditoria.json (ignorado pelo
// Git) e alimentam docs/AUDITORIA.md.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './browser.mjs';
import { startServer } from './static-server.mjs';
import { AUDIT_SOURCE } from './audit-lib.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const outDir = fileURLToPath(new URL('./__output__/', import.meta.url));
const PAGES = ['/', '/privacidade.html', '/404.html'];
const WIDTHS = [360, 768, 1024, 1440];
const THEMES = ['dark', 'light'];
const report = { generatedAt: new Date().toISOString(), runs: [], states: {} };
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
  await page?.send('Page.setFontSizes', { fontSizes: { standard: 16, fixed: 13 } });
});

after(async () => {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}auditoria.json`, JSON.stringify(report, null, 2));
  await browser?.close();
  await server?.close();
});

const json = async (expression) => JSON.parse(await page.evaluate(`JSON.stringify(${expression})`));

const KEYS = {
  Tab: { code: 'Tab', windowsVirtualKeyCode: 9 },
  Enter: { code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
  Escape: { code: 'Escape', windowsVirtualKeyCode: 27 },
};

async function press(key, modifiers = 0) {
  const base = { key, modifiers, ...KEYS[key] };
  await page.send('Input.dispatchKeyEvent', { type: base.text ? 'keyDown' : 'rawKeyDown', ...base });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}

async function open(path, { width = 1440, height = 900, theme = 'dark', media = {} } = {}) {
  await page.emulateMedia({ 'prefers-color-scheme': theme, ...media });
  await page.setViewport(width, height);
  await page.goto(`${server.url}${path}`);
  await page.evaluate(AUDIT_SOURCE);
  // Fontes carregadas: as medidas de caixa dependem delas.
  await page.evaluate('document.fonts.ready.then(() => true)');
  assert.equal(await page.evaluate('document.documentElement.dataset.theme'), theme);
}

const low = (items) => items.filter((item) => item.ratio < item.min);

// Percorre a página com Tab a partir do início. Campos com subcampos (data)
// recebem mais de um Tab: repetições seguidas contam uma vez.
async function tabWalk(limit) {
  const steps = [];
  for (let i = 0; i < limit; i += 1) {
    await press('Tab');
    const ring = await json('window.__vkAudit.focusRing()');
    if (ring.el === 'body') break;
    if (steps.length && steps[steps.length - 1].el === ring.el) continue;
    if (steps.length && steps[0].el === ring.el) break; // deu a volta
    steps.push(ring);
  }
  return steps;
}

const ringProblems = (steps) =>
  steps.filter((s) => !s.focusVisible || s.style !== 'solid' || s.width < 2 || s.ratio < 3 || !s.inViewport || s.obscuredBy)
    .map((s) => ({ el: s.el, focusVisible: s.focusVisible, style: s.style, width: s.width, ratio: s.ratio, fg: s.fg, bg: s.bg, inViewport: s.inViewport, obscuredBy: s.obscuredBy }));

// ---------- 1. Varredura: páginas × larguras × temas ----------
for (const path of PAGES) {
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      test(`${path} ${theme} ${width}px: contraste, Tab, foco, alvos e reflow`, async () => {
        await open(path, { width, height: 800, theme });
        const text = await json('window.__vkAudit.textContrast()');
        const expected = await json('window.__vkAudit.focusables().map(window.__vkAudit.describe)');
        const steps = await tabWalk(expected.length * 4 + 10);
        const reached = steps.map((s) => s.el);
        const targets = await json('window.__vkAudit.targets()');
        const smallTargets = targets.filter((t) => (t.width < 24 || t.height < 24) && !t.inline && !t.skip);
        const flow = await json('window.__vkAudit.overflow()');

        report.runs.push({
          path, theme, width,
          textChecked: text.length,
          minTextRatio: Math.min(...text.map((t) => t.ratio)),
          lowText: low(text),
          focusables: expected.length,
          reached: reached.length,
          minRingRatio: Math.min(...steps.map((s) => s.ratio)),
          ringProblems: ringProblems(steps),
          smallTargets,
          inlineTargets: targets.filter((t) => t.inline && (t.width < 24 || t.height < 24)),
          horizontalOverflow: flow.horizontal,
        });

        assert.deepEqual(low(text), [], 'texto abaixo do mínimo (1.4.3)');
        assert.deepEqual(reached, expected, 'Tab não percorre todos os focáveis na ordem do documento (2.1.1, 2.4.3)');
        assert.deepEqual(ringProblems(steps), [], 'foco invisível, fraco ou encoberto (2.4.7, 1.4.11, 2.4.11)');
        assert.deepEqual(smallTargets, [], 'alvo menor que 24×24 (2.5.8)');
        assert.equal(flow.horizontal, 0, 'rolagem horizontal');
      });
    }
  }
}

// Shift+Tab volta pela mesma ordem (sem armadilha no sentido inverso).
test('Shift+Tab percorre o index.html na ordem inversa', async () => {
  await open('/', { width: 1440 });
  const forward = (await tabWalk(80)).map((s) => s.el);
  // Do último focável para trás.
  const backward = [forward[forward.length - 1]];
  for (let i = 0; i < forward.length * 4; i += 1) {
    await press('Tab', 8);
    const el = await page.evaluate('window.__vkAudit.describe(document.activeElement)');
    if (el === 'body' || el === forward[0] && backward.at(-1) === forward[0]) break;
    if (backward.at(-1) !== el) backward.push(el);
    if (el === forward[0]) break;
  }
  assert.deepEqual(backward, [...forward].reverse());
});

// ---------- 2. Menu mobile aberto ----------
for (const theme of THEMES) {
  test(`menu aberto (360px, ${theme}): texto, foco nos links e borda do botão`, async () => {
    await open('/', { width: 360, height: 740, theme });
    await page.evaluate(`document.querySelector('.site-header__menu-toggle').focus()`);
    await press('Enter');
    const text = await json(`window.__vkAudit.textContrast().filter((t) => t.el.includes('site-header__link'))`);
    const steps = [];
    for (let i = 0; i < 5; i += 1) {
      await press('Tab');
      steps.push(await json('window.__vkAudit.focusRing()'));
    }
    const toggle = await json(`window.__vkAudit.borderContrast(document.querySelector('.site-header__menu-toggle'), 'top')`);
    const flow = await json('window.__vkAudit.overflow()');
    report.states[`menu-${theme}`] = { text, steps, toggle, horizontal: flow.horizontal };
    assert.equal(text.length, 5);
    assert.deepEqual(low(text), []);
    assert.deepEqual(ringProblems(steps), []);
    assert.ok(toggle.ratio >= 3, `borda do botão Menu ${toggle.ratio}:1`);
    assert.equal(flow.horizontal, 0);
  });
}

// ---------- 3. Hover (CSS.forcePseudoState) ----------
async function forceState(selector, states) {
  await page.send('DOM.enable');
  await page.send('CSS.enable');
  const { root: doc } = await page.send('DOM.getDocument', { depth: -1 });
  const { nodeId } = await page.send('DOM.querySelector', { nodeId: doc.nodeId, selector });
  await page.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: states });
  return async () => {
    await page.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
  };
}

const HOVER = [
  { selector: '.hero .btn--primary', kind: 'fill' },
  { selector: '.hero .btn--ghost', kind: 'border' },
  { selector: '.site-header__link[href="#pista"]', kind: 'text' },
  { selector: '.heats-cta', kind: 'text' },
  { selector: '.site-footer__link', kind: 'text' },
  { selector: '.theme-toggle__button:not([aria-pressed="true"])', kind: 'icon' },
];

for (const theme of THEMES) {
  test(`hover (${theme}): texto e bordas continuam com contraste`, async () => {
    await open('/', { width: 1440, theme });
    const results = [];
    for (const { selector, kind } of HOVER) {
      const reset = await forceState(selector, ['hover']);
      // Espera a transição de cor (--duration-theme, 200ms) terminar.
      await new Promise((resolve) => setTimeout(resolve, 300));
      const sel = JSON.stringify(selector);
      const r = await json(`(() => {
        const a = window.__vkAudit;
        const el = document.querySelector(${sel});
        const fg = a.parse(getComputedStyle(el).color);
        const bg = a.backgroundOf(el);
        const text = { fg: a.hex(fg), bg: a.hex(bg), ratio: a.ratio(fg, bg) };
        return { selector: ${sel}, hover: el.matches(':hover'), text, border: a.borderContrast(el, 'top'), fill: a.fillContrast(el) };
      })()`);
      await reset();
      results.push({ kind, ...r });
    }
    report.states[`hover-${theme}`] = results;
    for (const r of results) {
      assert.equal(r.hover, true, `${r.selector}: :hover não aplicado`);
      assert.ok(r.text.ratio >= 4.5, `${r.selector}: texto ${r.text.ratio}:1`);
      if (r.kind === 'border') assert.ok(r.border.ratio >= 3, `${r.selector}: borda ${r.border.ratio}:1`);
    }
  });
}

// ---------- 4. Seletor de tema ----------
for (const theme of THEMES) {
  test(`seletor de tema (${theme}): botão ativo e ícone inativo distinguíveis`, async () => {
    await open('/', { width: 1440, theme });
    const r = await json(`(() => {
      const a = window.__vkAudit;
      const active = document.querySelector('.theme-toggle__button[aria-pressed="true"]');
      const inactive = document.querySelector('.theme-toggle__button[aria-pressed="false"]');
      const icon = (el) => { const fg = a.parse(getComputedStyle(el).color); const bg = a.backgroundOf(el); return { fg: a.hex(fg), bg: a.hex(bg), ratio: a.ratio(fg, bg) }; };
      return {
        activeValue: active.dataset.themeValue,
        activeFill: a.fillContrast(active),
        activeBorder: a.borderContrast(active, 'top'),
        activeIcon: icon(active),
        inactiveIcon: icon(inactive),
        names: [...document.querySelectorAll('.theme-toggle__button')].map((b) => b.getAttribute('aria-label') + '|' + b.getAttribute('aria-pressed')),
      };
    })()`);
    report.states[`toggle-${theme}`] = r;
    assert.equal(r.activeValue, theme);
    // O botão ativo se distingue pelo preenchimento (Dark) ou pelo contorno (Light).
    const indicator = Math.max(r.activeFill.ratio ?? 0, r.activeBorder.none ? 0 : r.activeBorder.ratio);
    assert.ok(indicator >= 3, `estado ativo ${indicator}:1`);
    assert.ok(r.activeIcon.ratio >= 3 && r.inactiveIcon.ratio >= 3, JSON.stringify(r));
  });
}

// ---------- 5. Formulário: erro, modal e sucesso ----------
// O "Abrir" nunca navega: um ouvinte de teste cancela o clique.
const BLOCK_OPEN = `document.addEventListener('click', (e) => { if (e.target.closest('.modal-open')) e.preventDefault(); }, true); true`;

for (const theme of THEMES) {
  for (const width of [360, 1440]) {
    test(`formulário (${theme}, ${width}px): erro, modal e sucesso`, async () => {
      await open('/', { width, height: 800, theme });
      await page.evaluate(BLOCK_OPEN);
      // Erro: envio vazio.
      await page.evaluate(`document.querySelector('.quote-submit').scrollIntoView(); document.querySelector('.quote-submit').focus(); true`);
      await press('Enter');
      const error = await json(`(() => {
        const a = window.__vkAudit;
        const form = document.querySelector('.quote-form');
        const invalid = [...form.querySelectorAll('[aria-invalid="true"]')];
        return {
          focused: a.describe(document.activeElement),
          ring: a.focusRing(),
          text: a.textContrast().filter((t) => /quote-(error|summary)/.test(t.el) || t.el.startsWith('a') && t.el.includes('#quote-')),
          summaryBorder: a.borderContrast(form.querySelector('.quote-summary'), 'top'),
          invalidBorders: invalid.map((el) => a.borderContrast(el, 'bottom')),
          describedBy: invalid.map((el) => {
            const box = document.getElementById(el.getAttribute('aria-describedby'));
            return { field: el.id, ok: !!box && !box.hidden && box.textContent.trim().startsWith('✕Erro:') };
          }),
          inputBorders: [...form.querySelectorAll('.quote-input:not([aria-invalid="true"])')].map((el) => a.borderContrast(el, 'bottom')),
        };
      })()`);
      // Links do resumo: foco visível (o foco volta ao 1º campo em seguida).
      error.summaryRings = await json(`(() => {
        const links = [...document.querySelectorAll('.quote-summary a')];
        const rings = links.map((link) => { link.focus(); return window.__vkAudit.focusRing(); });
        document.getElementById('quote-nome').focus();
        return rings;
      })()`);
      assert.equal(error.focused, 'input.quote-input#quote-nome', 'foco no primeiro campo com erro');
      assert.ok(error.text.length >= 4, 'textos de erro medidos');
      assert.deepEqual(low(error.text), []);
      assert.ok(error.summaryBorder.ratio >= 3, `borda do resumo ${error.summaryBorder.ratio}:1`);
      assert.ok(error.invalidBorders.every((b) => b.ratio >= 3 && b.style === 'dashed'), JSON.stringify(error.invalidBorders));
      assert.ok(error.inputBorders.every((b) => b.ratio >= 3), JSON.stringify(error.inputBorders));
      assert.ok(error.describedBy.length >= 3 && error.describedBy.every((d) => d.ok), JSON.stringify(error.describedBy));
      assert.deepEqual(ringProblems([error.ring]), []);
      assert.equal(error.summaryRings.length, error.describedBy.length);
      assert.deepEqual(ringProblems(error.summaryRings), []);

      // Modal: dados válidos.
      await page.evaluate(`(() => {
        const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
        set('quote-nome', 'Maria Teste'); set('quote-whatsapp', '(47) 99999-0000'); set('quote-pilotos', '6');
        return true;
      })()`);
      await page.evaluate(`document.querySelector('.quote-submit').focus(); true`);
      await press('Enter');
      const modal = await json(`(() => {
        const a = window.__vkAudit;
        const dialog = document.querySelector('.modal');
        const scrim = a.parse(getComputedStyle(dialog, '::backdrop').backgroundColor);
        return {
          open: dialog.open,
          text: a.textContrast().filter((t) => t.el.startsWith('h3') || t.el.includes('modal')),
          ring: a.focusRing(),
          back: a.borderContrast(dialog.querySelector('.modal-back'), 'top'),
          dialogBorder: a.borderContrast(dialog, 'top'),
          // Superfície do modal contra a página escurecida pelo véu (só registro).
          surfaceVsBackdrop: (() => {
            const surface = a.parse(getComputedStyle(dialog).backgroundColor);
            const page = a.parse(getComputedStyle(document.body).backgroundColor);
            const behind = [0, 1, 2].map((i) => scrim[i] * scrim[3] + page[i] * (1 - scrim[3])).concat(1);
            return { fg: a.hex(surface), bg: a.hex(behind), ratio: a.ratio(surface, behind) };
          })(),
          scrim: scrim,
        };
      })()`);
      assert.equal(modal.open, true);
      assert.deepEqual(low(modal.text), []);
      assert.deepEqual(ringProblems([modal.ring]), []);
      assert.ok(modal.back.ratio >= 3, `borda do Voltar ${modal.back.ratio}:1`);
      // O foco circula só dentro do modal (armadilha intencional).
      const cycle = [];
      for (let i = 0; i < 4; i += 1) {
        await press('Tab');
        cycle.push(await json('window.__vkAudit.focusRing()'));
      }
      assert.deepEqual([...new Set(cycle.map((c) => c.el.split('[')[0]))].sort(), ['a.btn.btn--primary.modal-open', 'button.btn.btn--ghost.modal-back']);
      assert.deepEqual(ringProblems(cycle), []);

      // Sucesso: "Abrir".
      await page.evaluate(`document.querySelector('.modal-open').click(); true`);
      await page.evaluate('new Promise((r) => setTimeout(() => r(true), 50))');
      const success = await json(`(() => {
        const a = window.__vkAudit;
        const status = document.querySelector('.quote-status');
        return {
          state: document.querySelector('.quote-form').dataset.state,
          text: a.textContrast().filter((t) => t.el.includes('quote-status')),
          border: a.borderContrast(status, 'left'),
          role: status.getAttribute('role'),
          ring: a.focusRing(),
        };
      })()`);
      report.states[`form-${theme}-${width}`] = { error, modal, success };
      assert.equal(success.state, 'success');
      assert.equal(success.role, 'status');
      assert.deepEqual(low(success.text), []);
      assert.ok(success.border.ratio >= 3, `borda do sucesso ${success.border.ratio}:1`);
      assert.deepEqual(ringProblems([success.ring]), []);
    });
  }
}

// ---------- 6. Estrutura: árvore de acessibilidade ----------
for (const path of PAGES) {
  test(`${path}: lang, título, um h1, títulos sem salto, landmarks e nomes acessíveis`, async () => {
    await open(path, { width: 1440 });
    const doc = await json(`({ lang: document.documentElement.lang, title: document.title, headings: window.__vkAudit.headings() })`);
    await page.send('Accessibility.enable');
    const { nodes } = await page.send('Accessibility.getFullAXTree');
    const live = nodes.filter((n) => !n.ignored);
    const roles = live.map((n) => n.role?.value);
    const unnamed = live
      .filter((n) => ['button', 'link', 'textbox', 'spinbutton', 'combobox', 'navigation', 'group'].includes(n.role?.value))
      .filter((n) => !(n.name?.value ?? '').trim())
      .map((n) => n.role.value);
    const landmarks = ['banner', 'navigation', 'main', 'contentinfo'].map((role) => [role, roles.filter((r) => r === role).length]);
    const formNames = live.filter((n) => ['textbox', 'spinbutton', 'combobox'].includes(n.role?.value)).map((n) => `${n.role.value}:${n.name?.value}`);
    await page.send('Accessibility.disable');

    const levels = doc.headings.map((h) => h.level);
    const skips = levels.filter((level, i) => i > 0 && level > levels[i - 1] + 1);
    report.states[`structure-${path}`] = { ...doc, landmarks, unnamed, formNames };

    assert.equal(doc.lang, 'pt-BR');
    assert.match(doc.title, /Velocikart/);
    assert.equal(levels.filter((l) => l === 1).length, 1, 'um h1');
    assert.equal(levels[0], 1, 'o primeiro título é o h1');
    assert.deepEqual(skips, [], 'nível de título pulado');
    assert.deepEqual(landmarks, [['banner', 1], ['navigation', 1], ['main', 1], ['contentinfo', 1]]);
    assert.deepEqual(unnamed, [], 'controle sem nome acessível');
  });
}

test('formulário: rótulos e autocomplete de nome e telefone', async () => {
  await open('/', { width: 1440 });
  const fields = await json(`[...document.querySelectorAll('.quote-form .quote-input')].map((el) => ({
    id: el.id, label: el.labels?.[0]?.textContent.trim() ?? '', autocomplete: el.getAttribute('autocomplete'),
  }))`);
  report.states.formFields = fields;
  assert.ok(fields.every((f) => f.label), 'campo sem <label>');
  assert.equal(fields.find((f) => f.id === 'quote-nome').autocomplete, 'name');
  assert.equal(fields.find((f) => f.id === 'quote-whatsapp').autocomplete, 'tel');
});

// ---------- 7. Reflow a 320 px (1.4.10) ----------
for (const path of PAGES) {
  for (const theme of THEMES) {
    test(`${path} ${theme} 320px: sem rolagem horizontal, nem com o menu aberto`, async () => {
      await open(path, { width: 320, height: 640, theme });
      const closed = await json('window.__vkAudit.overflow()');
      await page.evaluate(`document.querySelector('.site-header__menu-toggle').click(); true`);
      const opened = await json('window.__vkAudit.overflow()');
      report.states[`reflow-${path}-${theme}`] = { closed, opened };
      assert.equal(closed.horizontal, 0, JSON.stringify(closed.outside));
      assert.equal(opened.horizontal, 0, JSON.stringify(opened.outside));
      assert.deepEqual(closed.clipped, []);
    });
  }
}

// ---------- 8. Zoom (1.4.4) e espaçamento de texto (1.4.12) ----------
for (const path of PAGES) {
  test(`${path}: texto a 200% (fonte padrão 32px) e zoom de 200% (640px a 2x) sem perda`, async () => {
    // Zoom só de texto: a fonte padrão do navegador dobra (os tamanhos em rem acompanham).
    await page.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
    await open(path, { width: 1280, height: 800 });
    const textZoom = await json(`({ ...window.__vkAudit.overflow(), rootFont: getComputedStyle(document.documentElement).fontSize,
      h1: getComputedStyle(document.querySelector('h1')).fontSize })`);
    await page.send('Page.setFontSizes', { fontSizes: { standard: 16, fixed: 13 } });
    // Zoom de página de 200% numa tela de 1280px equivale a 640px CSS com DPR 2.
    await page.setViewport(640, 400, 2);
    await page.goto(`${server.url}${path}`);
    await page.evaluate(AUDIT_SOURCE);
    const pageZoom = await json('window.__vkAudit.overflow()');
    report.states[`zoom-${path}`] = { textZoom, pageZoom };
    assert.equal(textZoom.rootFont, '32px');
    assert.equal(textZoom.horizontal, 0, JSON.stringify(textZoom.outside));
    assert.deepEqual(textZoom.clipped, []);
    assert.equal(pageZoom.horizontal, 0);
    assert.deepEqual(pageZoom.clipped, []);
  });

  for (const width of [360, 1440]) {
    test(`${path} ${width}px: espaçamento de texto da 1.4.12 sem corte nem sobreposição`, async () => {
      await open(path, { width, height: 800 });
      const before = await json(`window.__vkAudit.focusables().length`);
      // Pelo CSSOM, elemento a elemento (a CSP style-src 'self' da VK-017
      // bloquearia um <style> injetado). em → px pelo tamanho de cada elemento.
      const applied = await json(`(() => {
        for (const el of document.querySelectorAll('body *')) {
          const size = parseFloat(getComputedStyle(el).fontSize);
          el.style.setProperty('line-height', '1.5', 'important');
          el.style.setProperty('letter-spacing', (0.12 * size) + 'px', 'important');
          el.style.setProperty('word-spacing', (0.16 * size) + 'px', 'important');
          if (el.matches('p')) el.style.setProperty('margin-bottom', (2 * size) + 'px', 'important');
        }
        const h1 = getComputedStyle(document.querySelector('h1'));
        return { lineHeight: parseFloat(h1.lineHeight) / parseFloat(h1.fontSize), letterSpacing: parseFloat(h1.letterSpacing) / parseFloat(h1.fontSize) };
      })()`);
      assert.ok(Math.abs(applied.lineHeight - 1.5) < 0.01 && Math.abs(applied.letterSpacing - 0.12) < 0.01, `espaçamento não aplicado: ${JSON.stringify(applied)}`);
      const r = await json(`(() => {
        const a = window.__vkAudit;
        const hero = document.querySelector('.hero');
        const text = document.querySelector('.hero__text');
        return { ...a.overflow(), heroFits: !hero || text.getBoundingClientRect().bottom <= hero.getBoundingClientRect().bottom + 1,
          focusables: a.focusables().length };
      })()`);
      report.states[`spacing-${path}-${width}`] = r;
      assert.equal(r.horizontal, 0, JSON.stringify(r.outside));
      assert.deepEqual(r.clipped, []);
      assert.equal(r.heroFits, true);
      assert.equal(r.focusables, before);
    });
  }
}

// ---------- 9. Movimento (2.3.1, 2.3.3) ----------
test('reduced-motion: bandeira parada, spinner sem giro e transições zeradas', async () => {
  await open('/', { width: 1440, media: { 'prefers-reduced-motion': 'reduce' } });
  const r = await json(`(() => {
    const spinner = document.createElement('span');
    spinner.className = 'spinner';
    document.body.append(spinner);
    const s = getComputedStyle(spinner);
    const out = {
      flag: document.querySelector('.hero__flag').dataset.flagState,
      spinnerDuration: s.animationDuration,
      spinnerIterations: s.animationIterationCount,
      btnTransition: getComputedStyle(document.querySelector('.btn')).transitionDuration,
    };
    spinner.remove();
    return out;
  })()`);
  report.states.reducedMotion = r;
  assert.equal(r.flag, 'static');
  assert.equal(r.spinnerIterations, '1');
  assert.ok(parseFloat(r.spinnerDuration) <= 0.001, r.spinnerDuration);
  assert.ok(r.btnTransition.split(',').every((d) => parseFloat(d) <= 0.001), r.btnTransition);
});
