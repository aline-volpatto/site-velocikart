import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contrastRatio, checkPairs, hexToRgb } from '../../scripts/contrast-check.mjs';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.01, `${actual} ≠ ${expected}`);

test('razões de referência da WCAG e do Design System', () => {
  near(contrastRatio('#000000', '#FFFFFF'), 21);
  near(contrastRatio('#FFFFFF', '#FFFFFF'), 1);
  near(contrastRatio('#FDAB01', '#FFFFFF'), 1.91); // DESIGN_SYSTEM.md §4
  assert.ok(contrastRatio('#FDAB01', '#000000') > 10.9); // ≈ 11,0:1
});

test('a ordem das cores não altera a razão', () => {
  assert.equal(contrastRatio('#4D4D4D', '#FFFFFF'), contrastRatio('#FFFFFF', '#4D4D4D'));
});

test('rejeita cor em formato inválido', () => {
  assert.throws(() => hexToRgb('#FFF'), /Cor inválida/);
  assert.throws(() => hexToRgb('amarelo'), /Cor inválida/);
});

test('reprova texto abaixo de 4,5:1 e UI abaixo de 3:1', () => {
  const results = checkPairs({
    themes: { light: { fg: '#FDAB01', bg: '#FFFFFF', gray: '#949494' } },
    pairs: [
      { fg: 'fg', bg: 'bg', kind: 'text' }, // 1,91:1
      { fg: 'fg', bg: 'bg', kind: 'ui' }, // 1,91:1
      { fg: 'gray', bg: 'bg', kind: 'ui' }, // ≈ 3,03:1
      { fg: 'gray', bg: 'bg', kind: 'text' },
    ],
  });
  assert.deepEqual(results.map((r) => r.pass), [false, false, true, false]);
});

test('acusa token ausente e tipo de par desconhecido', () => {
  const themes = { dark: { a: '#000000' } };
  assert.throws(() => checkPairs({ themes, pairs: [{ fg: 'a', bg: 'b', kind: 'text' }] }), /Token ausente/);
  assert.throws(() => checkPairs({ themes, pairs: [{ fg: 'a', bg: 'a', kind: 'x' }] }), /desconhecido/);
});

test('todos os pares de tokens aprovados passam nos dois temas', () => {
  const config = JSON.parse(readFileSync(new URL('../contrast-pairs.json', import.meta.url), 'utf8'));
  const failures = checkPairs(config).filter((r) => !r.pass);
  assert.deepEqual(failures, []);
});

test('o limite de 4,5:1 é exato, sem arredondamento', () => {
  // #777777 sobre branco ≈ 4,48:1 (reprova); #767676 ≈ 4,54:1 (aprova).
  const results = checkPairs({
    themes: { t: { bg: '#FFFFFF', abaixo: '#777777', acima: '#767676' } },
    pairs: [
      { fg: 'abaixo', bg: 'bg', kind: 'text' },
      { fg: 'acima', bg: 'bg', kind: 'text' },
    ],
  });
  assert.ok(results[0].ratio < 4.5 && results[0].ratio > 4.47);
  assert.deepEqual(results.map((r) => r.pass), [false, true]);
});

test('a CLI sai com código 1 quando algum par reprova e 0 quando todos passam', async () => {
  const { spawnSync } = await import('node:child_process');
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'vk-contrast-'));
  const script = new URL('../../scripts/contrast-check.mjs', import.meta.url).pathname;
  const run = (fg) => {
    const file = join(dir, `${fg.slice(1)}.json`);
    writeFileSync(file, JSON.stringify({ themes: { t: { fg, bg: '#FFFFFF' } }, pairs: [{ fg: 'fg', bg: 'bg', kind: 'text' }] }));
    return spawnSync(process.execPath, [script, file], { encoding: 'utf8' }).status;
  };
  try {
    assert.equal(run('#FDAB01'), 1);
    assert.equal(run('#000000'), 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
