#!/usr/bin/env node
// Verifica o contraste (WCAG 2.2) de todos os pares de tokens, nos dois temas.
// Texto: mínimo 4,5:1 (1.4.3). Componentes de interface: mínimo 3:1 (1.4.11).
//
// Uso: node scripts/contrast-check.mjs [arquivo-de-pares.json]
// Padrão: tests/contrast-pairs.json. Sai com código 1 se algum par reprovar.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MINIMUM = { text: 4.5, ui: 3 };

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

function main([file = 'tests/contrast-pairs.json']) {
  const results = checkPairs(JSON.parse(readFileSync(file, 'utf8')));
  for (const r of results) {
    const mark = r.pass ? 'ok   ' : 'FALHA';
    console.log(`${mark} [${r.theme}] ${r.fg} sobre ${r.bg}: ${r.ratio.toFixed(2)}:1 (mín. ${r.minimum}:1, ${r.kind})`);
  }
  const failures = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - failures}/${results.length} pares aprovados.`);
  if (failures) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
