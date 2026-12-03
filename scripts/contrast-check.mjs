#!/usr/bin/env node
// Verifica o contraste (WCAG 2.2) de todos os pares de tokens, nos dois temas.
// Texto: mínimo 4,5:1 (1.4.3). Componentes de interface: mínimo 3:1 (1.4.11).
// Os valores vêm de assets/css/variables.css; os pares, de tests/contrast-pairs.json.
//
// Uso: node scripts/contrast-check.mjs [pares.json] [variables.css]
// Sai com código 1 se algum par reprovar.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MINIMUM = { text: 4.5, ui: 3 };
export const THEMES = ['dark', 'light'];

export function hexToRgb(hex) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) throw new Error(`Cor inválida: ${hex} (use #RRGGBB)`);
  const n = parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Luminância relativa (WCAG 2.x).
export function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a, b) {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ---------- Leitura de variables.css ----------
// Parser propositalmente simples: lê só os blocos sem chaves internas
// (`:root {…}`, `[data-theme="dark"] {…}` e o fallback por prefers-color-scheme).

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

// "--a: 1; color-scheme: dark;" → { '--a': '1', 'color-scheme': 'dark' }
export function readDeclarations(body) {
  const declarations = {};
  for (const part of body.split(';')) {
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    const name = part.slice(0, colon).trim();
    if (name) declarations[name] = part.slice(colon + 1).trim();
  }
  return declarations;
}

function readBlocks(css, pattern) {
  const blocks = {};
  for (const [, key, body] of stripComments(css).matchAll(pattern)) {
    blocks[key] = { ...blocks[key], ...readDeclarations(body) };
  }
  return blocks;
}

// Devolve os blocos crus, sem resolver var().
export function parseTokenFile(css) {
  const root = readBlocks(css, /(?<![\w\])-])(:root)\s*\{([^{}]*)\}/g)[':root'] ?? {};
  const themes = readBlocks(css, /\[data-theme="([\w-]+)"\]\s*\{([^{}]*)\}/g);
  const fallback = readBlocks(
    css,
    /@media\s*\(\s*prefers-color-scheme:\s*([\w-]+)\s*\)\s*\{\s*:root:not\(\[data-theme\]\)\s*\{([^{}]*)\}\s*\}/g,
  );
  return { root, themes, fallback };
}

// Substitui var(--x) pelo valor de --x no escopo, recursivamente.
// `cache` guarda cada token já resolvido: sem ele, var() em diamante
// (--a → --b e --c → --d …) custaria 2^n chamadas. `seen` é o caminho atual,
// usado só para detectar referência circular.
export function resolveValue(value, scope, seen = new Set(), cache = new Map()) {
  return value.replace(/var\(\s*(--[\w-]+)\s*\)/g, (_, name) => {
    if (cache.has(name)) return cache.get(name);
    if (seen.has(name)) throw new Error(`Referência circular em ${name}`);
    if (!(name in scope)) throw new Error(`Token não definido: ${name}`);
    seen.add(name);
    const resolved = resolveValue(scope[name], scope, seen, cache);
    seen.delete(name);
    cache.set(name, resolved);
    return resolved;
  });
}

export function resolveScope(declarations) {
  const cache = new Map();
  return Object.fromEntries(
    Object.entries(declarations).map(([name, value]) => [name, resolveValue(value, declarations, new Set(), cache)]),
  );
}

// { dark: {...}, light: {...} } com :root herdado e var() resolvido.
export function themesFromCss(css) {
  const { root, themes } = parseTokenFile(css);
  for (const theme of THEMES) {
    if (!themes[theme]) throw new Error(`Bloco [data-theme="${theme}"] ausente em variables.css`);
  }
  return Object.fromEntries(THEMES.map((theme) => [theme, resolveScope({ ...root, ...themes[theme] })]));
}

// ---------- Verificação ----------

// Avalia cada par em cada tema. Não arredonda antes de comparar:
// 4,49:1 reprova, mesmo que apareça como 4,5 no relatório.
export function checkPairs({ themes, pairs }) {
  const results = [];
  for (const [theme, tokens] of Object.entries(themes)) {
    for (const { fg, bg, kind } of pairs) {
      const minimum = MINIMUM[kind];
      if (!minimum) throw new Error(`Tipo de par desconhecido: ${kind}`);
      for (const token of [fg, bg]) {
        if (!(token in tokens)) throw new Error(`Token ausente no tema ${theme}: ${token}`);
      }
      const ratio = contrastRatio(tokens[fg], tokens[bg]);
      results.push({ theme, fg, bg, kind, ratio, minimum, pass: ratio >= minimum });
    }
  }
  return results;
}

function main([pairsFile = 'tests/contrast-pairs.json', tokensFile = 'assets/css/variables.css']) {
  const { pairs } = JSON.parse(readFileSync(pairsFile, 'utf8'));
  const themes = themesFromCss(readFileSync(tokensFile, 'utf8'));
  const results = checkPairs({ themes, pairs });
  for (const r of results) {
    const mark = r.pass ? 'ok   ' : 'FALHA';
    console.log(`${mark} [${r.theme}] ${r.fg} sobre ${r.bg}: ${r.ratio.toFixed(2)}:1 (mín. ${r.minimum}:1, ${r.kind})`);
  }
  const failures = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - failures}/${results.length} pares aprovados (${tokensFile}).`);
  if (failures) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
