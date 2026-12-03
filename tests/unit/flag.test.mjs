// Hero (VK-008): funções puras da bandeira e conteúdo estático do hero no index.html.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CELL,
  FADE_REACH,
  backingSize,
  displacePoint,
  fadeAlpha,
  flagState,
  foldShade,
  parseAlpha,
  parseRgbTriplet,
  toCanvasColor,
  wavePhase,
} from '../../assets/js/flag.js';
import { buildWhatsAppLink } from '../../assets/js/whatsapp.js';
import { DEFAULT_WHATSAPP_MESSAGE, OPENING_HOURS } from '../../assets/js/business.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const html = readFileSync(join(root, 'index.html'), 'utf8');
const hero = /<!-- @region VK-008 hero:start -->([\s\S]*?)<!-- @region VK-008 hero:end -->/.exec(html)[1];

const close = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-9, `${label}: ${actual} ≠ ${expected}`);

test('a importação em Node não toca o DOM e as células têm 30px (v3)', () => {
  assert.equal(CELL, 30);
  assert.equal(FADE_REACH, 0.6);
});

test('wavePhase segue a fórmula da v3: x·0,018 − t·0,0022 + y·0,004', () => {
  close(wavePhase(0, 0, 0), 0, 'origem');
  close(wavePhase(100, 50, 1000), 100 * 0.018 - 1000 * 0.0022 + 50 * 0.004, 'ponto qualquer');
  // A onda anda para a direita com o tempo: avançar t equivale a recuar x.
  close(wavePhase(100, 0, 1000), wavePhase(100 - 1000 * 0.0022 / 0.018, 0, 0), 'deslocamento');
});

test('displacePoint desloca até 4px em x e 9px·(0,4 + x/W) em y', () => {
  assert.deepEqual(displacePoint(0, 0, 0, 300), [0, 0]);
  const width = 300;
  for (let x = -30; x <= 330; x += 15) {
    for (const t of [0, 400, 1234]) {
      const [dx, dy] = displacePoint(x, 60, t, width);
      const wave = Math.sin(wavePhase(x, 60, t));
      close(dx, x + wave * 4, `x em ${x}`);
      close(dy, 60 + wave * 9 * (0.4 + x / width), `y em ${x}`);
      assert.ok(Math.abs(dx - x) <= 4 + 1e-9);
    }
  }
  // Largura zero não gera NaN nem Infinity.
  assert.ok(displacePoint(10, 10, 0, 0).every(Number.isFinite));
});

test('foldShade fica entre 0,3 e 1 e vale 1 na crista', () => {
  close(foldShade(0, 0), 1, 'crista');
  for (let x = 0; x < 600; x += 7) {
    for (const t of [0, 333, 9999]) {
      const shade = foldShade(x, t);
      assert.ok(shade >= 0.3 - 1e-9 && shade <= 1 + 1e-9, `${shade}`);
    }
  }
});

test('fadeAlpha: 0 na borda voltada ao texto, 1 a partir de 60% da largura, crescente', () => {
  assert.equal(fadeAlpha(0, 500), 0);
  assert.equal(fadeAlpha(-20, 500), 0);
  assert.equal(fadeAlpha(500 * FADE_REACH, 500), 1);
  assert.equal(fadeAlpha(500, 500), 1);
  close(fadeAlpha(150, 500), 0.5, 'meio da rampa');
  let previous = -1;
  for (let x = 0; x <= 500; x += 10) {
    const alpha = fadeAlpha(x, 500);
    assert.ok(alpha >= previous);
    previous = alpha;
  }
  assert.equal(fadeAlpha(10, 0), 0);
});

test('parseRgbTriplet lê --flag-rgb e rejeita valores inválidos', () => {
  assert.deepEqual(parseRgbTriplet('255, 255, 255'), [255, 255, 255]);
  assert.deepEqual(parseRgbTriplet(' 0,0,0 '), [0, 0, 0]);
  assert.deepEqual(parseRgbTriplet('0 0 0'), [0, 0, 0]);
  for (const bad of ['', undefined, '255, 255', '1, 2, 3, 4', '256, 0, 0', '-1, 0, 0', 'a, b, c', '1.5, 0, 0']) {
    assert.equal(parseRgbTriplet(bad), null, String(bad));
  }
});

test('toCanvasColor monta #rrggbbaa a partir do token, com opacidade limitada', () => {
  assert.equal(toCanvasColor([255, 255, 255], 1), '#ffffffff');
  assert.equal(toCanvasColor([0, 0, 0], 0), '#00000000');
  assert.equal(toCanvasColor([253, 171, 1]), '#fdab01ff');
  assert.equal(toCanvasColor([0, 0, 0], 2), '#000000ff');
  assert.equal(toCanvasColor([0, 0, 0], -1), '#00000000');
});

test('parseAlpha lê --flag-alpha entre 0 e 1', () => {
  assert.equal(parseAlpha('0.10'), 0.1);
  assert.equal(parseAlpha(' .08'), 0.08);
  assert.equal(parseAlpha(''), 0);
  assert.equal(parseAlpha('x'), 0);
  assert.equal(parseAlpha('3'), 1);
  assert.equal(parseAlpha('0.5abc'), 0);
});

test('backingSize multiplica pelo DPR e arredonda', () => {
  assert.deepEqual(backingSize(512, 380, 1), { width: 512, height: 380 });
  assert.deepEqual(backingSize(512, 380, 2), { width: 1024, height: 760 });
  assert.deepEqual(backingSize(100.5, 33.3, 1.5), { width: 151, height: 50 });
  assert.deepEqual(backingSize(10, 10, 0), { width: 10, height: 10 });
  assert.deepEqual(backingSize(512, 380, 8), { width: 1024, height: 760 }, 'DPR limitado a 2');
});

test('flagState: reduced-motion → static; fora da tela ou aba oculta → paused', () => {
  assert.equal(flagState({ reducedMotion: false, visible: true, pageHidden: false }), 'running');
  assert.equal(flagState({ reducedMotion: false, visible: false, pageHidden: false }), 'paused');
  assert.equal(flagState({ reducedMotion: false, visible: true, pageHidden: true }), 'paused');
  assert.equal(flagState({ reducedMotion: true, visible: true, pageHidden: false }), 'static');
  assert.equal(flagState({ reducedMotion: true, visible: false, pageHidden: true }), 'static');
});

test('flag.js não tem literal de cor (HEX, rgb()) nem innerHTML', () => {
  const source = readFileSync(join(root, 'assets/js/flag.js'), 'utf8');
  assert.doesNotMatch(source, /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
  assert.doesNotMatch(source, /innerHTML/);
});

test('hero: o href do "Agendar" é buildWhatsAppLink(DEFAULT_WHATSAPP_MESSAGE)', () => {
  const anchor = /<a class="btn btn--primary" href="([^"]+)"([^>]*)>/.exec(hero);
  assert.ok(anchor, 'CTA primário ausente no hero');
  assert.equal(anchor[1], buildWhatsAppLink(DEFAULT_WHATSAPP_MESSAGE));
  assert.match(anchor[2], /target="_blank"/);
  assert.match(anchor[2], /rel="noopener noreferrer"/);
});

test('hero: textos da issue, "Empresas" para #empresas e horário de business.js', () => {
  assert.match(hero, /<p class="hero__kicker">Kart indoor · Porto Belo<\/p>/);
  assert.match(hero, /<h1 [^>]*>Acelere na <em>pista indoor<\/em><\/h1>/);
  assert.match(hero, />Pista coberta, chuva ou sol\. Escolha a bateria e agende pelo WhatsApp\.</);
  assert.match(hero, /<a class="btn btn--ghost" href="#empresas">Empresas<\/a>/);
  const { openDays, opens, closes, closedDays } = OPENING_HOURS;
  const days = openDays[0].toUpperCase() + openDays.slice(1);
  assert.ok(hero.includes(`<b>${days}, das ${opens} às ${closes}</b> · ${closedDays} fechado`), 'horário diferente de business.js');
});

test('hero: canvas decorativo e script do módulo na própria região', () => {
  assert.match(hero, /<canvas class="hero__flag" aria-hidden="true"><\/canvas>/);
  assert.match(hero, /<script type="module" src="assets\/js\/flag\.js"><\/script>/);
});
