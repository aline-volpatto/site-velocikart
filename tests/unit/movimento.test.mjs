// Movimento da bandeira (VK-021, WCAG 2.3.1): nada pisca mais de 3 vezes por
// segundo. Cada ponto da bandeira oscila numa senoide (wavePhase) e o brilho
// das dobras (foldShade) segue a mesma fase; a frequência sai da fórmula.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { foldShade, wavePhase } from '../../assets/js/flag.js';

// Variação de fase por milissegundo, medida na própria fórmula.
const radiansPerMs = Math.abs(wavePhase(0, 0, 1) - wavePhase(0, 0, 0));
const periodMs = (2 * Math.PI) / radiansPerMs;

test('a onda e as dobras completam um ciclo em mais de 1/3 s (menos de 3 ciclos por segundo)', () => {
  assert.ok(periodMs > 1000 / 3, `período ${periodMs.toFixed(0)} ms`);
  // Hoje: ~2,9 s por ciclo, cerca de 0,35 Hz.
  assert.ok(periodMs > 2000, `período ${periodMs.toFixed(0)} ms (era ~2856 ms)`);
});

// Maior --flag-alpha dos temas, lido de variables.css (hoje 0.10 no Dark e 0.08 no Light).
const css = readFileSync(new URL('../../assets/css/variables.css', import.meta.url), 'utf8');
const MAX_FLAG_ALPHA = Math.max(...[...css.matchAll(/--flag-alpha:\s*([\d.]+)/g)].map(([, v]) => Number(v)));

test('a opacidade dos quadrados (até --flag-alpha) muda no máximo 0,2 ponto percentual por quadro de 16 ms', () => {
  // Basta medir em x = 0: foldShade(x, t) = 0,65 + 0,35·cos(x·WAVE_X − t·WAVE_SPEED).
  // Mudar x só desloca a fase da mesma senoide no tempo; a maior variação por
  // quadro (amplitude × velocidade × 16 ms) é a mesma em qualquer coluna, e o
  // laço percorre um período inteiro, então passa pelo ponto de maior inclinação.
  let worst = 0;
  for (let t = 0; t < periodMs; t += 16) {
    worst = Math.max(worst, Math.abs(foldShade(0, t + 16) - foldShade(0, t)) * MAX_FLAG_ALPHA);
  }
  assert.ok(worst <= 0.002, `variação de ${(worst * 100).toFixed(3)} p.p. por quadro`);
});
