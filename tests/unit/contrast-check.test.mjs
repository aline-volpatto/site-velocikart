import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  checkPairs,
  contrastRatio,
  hexToRgb,
  parseTokenFile,
  readDeclarations,
  resolveScope,
  resolveValue,
  themesFromCss,
} from '../../scripts/contrast-check.mjs';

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

test('todos os pares de tokens aprovados passam nos dois temas (valores de variables.css)', () => {
  const { pairs } = JSON.parse(readFileSync(new URL('../contrast-pairs.json', import.meta.url), 'utf8'));
  const themes = themesFromCss(readFileSync(new URL('../../assets/css/variables.css', import.meta.url), 'utf8'));
  assert.ok(pairs.length > 0);
  assert.equal('themes' in JSON.parse(readFileSync(new URL('../contrast-pairs.json', import.meta.url), 'utf8')), false);
  const failures = checkPairs({ themes, pairs }).filter((r) => !r.pass);
  assert.deepEqual(failures, []);
});

const SAMPLE_CSS = `
@layer tokens {
  :root { --brand: #FDAB01; --ink: #000000; /* comentário: #123456 */ }
  [data-theme="dark"] { color-scheme: dark; --bg: var(--ink); --fg: var(--brand); }
  [data-theme="light"] { color-scheme: light; --bg: #FFFFFF; --fg: var(--ink); }
  @media (prefers-color-scheme: dark) { :root:not([data-theme]) { --bg: var(--ink); } }
}`;

test('lê :root, os blocos [data-theme] e o fallback, sem confundir :root:not()', () => {
  const { root, themes, fallback } = parseTokenFile(SAMPLE_CSS);
  assert.deepEqual(root, { '--brand': '#FDAB01', '--ink': '#000000' });
  assert.deepEqual(Object.keys(themes), ['dark', 'light']);
  assert.equal(themes.dark['color-scheme'], 'dark');
  assert.deepEqual(fallback, { dark: { '--bg': 'var(--ink)' } });
});

test('resolve var() herdando o :root em cada tema', () => {
  const themes = themesFromCss(SAMPLE_CSS);
  assert.equal(themes.dark['--bg'], '#000000');
  assert.equal(themes.dark['--fg'], '#FDAB01');
  assert.equal(themes.light['--fg'], '#000000');
  assert.equal(themes.light['--brand'], '#FDAB01');
});

test('acusa tema ausente, token indefinido e referência circular', () => {
  assert.throws(() => themesFromCss(':root { --a: #000000; }'), /data-theme="dark"/);
  assert.throws(() => resolveValue('var(--x)', {}), /não definido/);
  assert.throws(() => resolveValue('var(--a)', { '--a': 'var(--b)', '--b': 'var(--a)' }), /circular/);
});

test('var() em diamante com 25 níveis resolve em menos de 200 ms (memoização)', () => {
  // --l0 → --l1 duas vezes → --l2 duas vezes … sem cache seriam 2^25 chamadas.
  // O último nível é vazio para que o tamanho do resultado não cresça.
  const LEVELS = 25;
  const scope = { [`--l${LEVELS}`]: '' };
  for (let i = 0; i < LEVELS; i += 1) scope[`--l${i}`] = `var(--l${i + 1})var(--l${i + 1})`;
  const start = performance.now();
  const resolved = resolveScope(scope);
  const elapsed = performance.now() - start;
  assert.equal(resolved['--l0'], '');
  assert.ok(elapsed < 200, `levou ${elapsed.toFixed(1)} ms`);
  const startValue = performance.now();
  assert.equal(resolveValue('var(--l0)', scope), '');
  assert.ok(performance.now() - startValue < 200);
});

test('a memoização não esconde referência circular nem altera valores compartilhados', () => {
  assert.throws(() => resolveScope({ '--a': 'var(--b)', '--b': 'var(--c)', '--c': 'var(--a)' }), /circular/);
  assert.deepEqual(resolveScope({ '--x': '#000000', '--a': 'var(--x)', '--b': 'var(--x) var(--a)' }), {
    '--x': '#000000',
    '--a': '#000000',
    '--b': '#000000 #000000',
  });
});

test('readDeclarations ignora trechos sem dois-pontos', () => {
  assert.deepEqual(readDeclarations(' --a: 1 ;  ; lixo ; --b:rgb(0 0 0 / 0.5)'), { '--a': '1', '--b': 'rgb(0 0 0 / 0.5)' });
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
    const name = fg.slice(1);
    const pairsFile = join(dir, `${name}.json`);
    const tokensFile = join(dir, `${name}.css`);
    writeFileSync(pairsFile, JSON.stringify({ pairs: [{ fg: '--fg', bg: '--bg', kind: 'text' }] }));
    const block = `{ --fg: ${fg}; --bg: #FFFFFF; }`;
    writeFileSync(tokensFile, `[data-theme="dark"] ${block}\n[data-theme="light"] ${block}`);
    return spawnSync(process.execPath, [script, pairsFile, tokensFile], { encoding: 'utf8' }).status;
  };
  try {
    assert.equal(run('#FDAB01'), 1);
    assert.equal(run('#000000'), 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
