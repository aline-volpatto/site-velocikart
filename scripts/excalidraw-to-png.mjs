#!/usr/bin/env node
// Converte um diagrama .excalidraw em PNG sem dependências:
// gera um SVG a partir dos elementos e usa o Chrome headless já instalado
// para rasterizá-lo.
//
// Uso: node scripts/excalidraw-to-png.mjs <entrada.excalidraw> [saida.png]
// Variável opcional: CHROME_PATH (caminho do executável do Chrome).
//
// Suporta os elementos usados nos diagramas do projeto: rectangle, ellipse,
// diamond, text e arrow/line. Traço sempre reto (ignora roughness).

import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PADDING = 10;
const SCALE = 2;
const FONTS = {
  1: 'Virgil, "Comic Sans MS", cursive',
  2: 'Helvetica, Arial, sans-serif',
  3: '"Cascadia Code", Menlo, monospace',
};

const escapeXml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);

const fill = (el) => (el.backgroundColor === 'transparent' ? 'none' : el.backgroundColor);

function strokeAttrs(el) {
  const attrs = [`stroke="${escapeXml(el.strokeColor)}"`, `stroke-width="${el.strokeWidth}"`];
  if (el.strokeStyle === 'dashed') attrs.push(`stroke-dasharray="8 ${8 + el.strokeWidth}"`);
  if (el.strokeStyle === 'dotted') attrs.push(`stroke-dasharray="1.5 ${6 + el.strokeWidth}"`);
  return attrs.join(' ');
}

// Raio "adaptativo" do Excalidraw (roundness tipo 3): 25% do menor lado, até 32 px.
function cornerRadius(el) {
  if (!el.roundness) return 0;
  const side = Math.min(el.width, el.height);
  return el.roundness.type === 3 && side > 128 ? 32 : side * 0.25;
}

function arrowhead(tip, from, size) {
  const angle = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
  const spread = Math.PI / 9; // 20°
  const p = (a) => [tip[0] - size * Math.cos(a), tip[1] - size * Math.sin(a)];
  const [a, b] = [p(angle - spread), p(angle + spread)];
  return `M${a[0]} ${a[1]} L${tip[0]} ${tip[1]} L${b[0]} ${b[1]}`;
}

function renderLinear(el) {
  const pts = el.points.map(([px, py]) => [el.x + px, el.y + py]);
  const parts = [`M${pts.map((p) => p.join(' ')).join(' L')}`];
  const size = (i, j) => Math.min(25, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) / 2);
  if (pts.length > 1) {
    const n = pts.length - 1;
    if (el.endArrowhead) parts.push(arrowhead(pts[n], pts[n - 1], size(n, n - 1)));
    if (el.startArrowhead) parts.push(arrowhead(pts[0], pts[1], size(0, 1)));
  }
  return `<path d="${parts.join(' ')}" fill="none" ${strokeAttrs(el)} stroke-linecap="round" stroke-linejoin="round"/>`;
}

function renderText(el) {
  const lineHeight = el.fontSize * (el.lineHeight ?? 1.25);
  const anchor = { left: 'start', center: 'middle', right: 'end' }[el.textAlign] ?? 'start';
  const x = el.textAlign === 'center' ? el.x + el.width / 2 : el.textAlign === 'right' ? el.x + el.width : el.x;
  const lines = String(el.text).split('\n');
  // Linha base: centraliza a fonte dentro da altura de linha.
  const baseline = (i) => el.y + i * lineHeight + (lineHeight - el.fontSize) / 2 + el.fontSize * 0.8;
  const tspans = lines
    .map((line, i) => `<tspan x="${x}" y="${baseline(i)}">${escapeXml(line)}</tspan>`)
    .join('');
  return `<text font-family="${escapeXml(FONTS[el.fontFamily] ?? FONTS[2])}" font-size="${el.fontSize}" fill="${escapeXml(el.strokeColor)}" text-anchor="${anchor}" xml:space="preserve">${tspans}</text>`;
}

function renderElement(el) {
  const common = `fill="${escapeXml(fill(el))}" ${strokeAttrs(el)}`;
  switch (el.type) {
    case 'rectangle': {
      const r = cornerRadius(el);
      return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${r}" ry="${r}" ${common}/>`;
    }
    case 'ellipse':
      return `<ellipse cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" rx="${el.width / 2}" ry="${el.height / 2}" ${common}/>`;
    case 'diamond': {
      const { x, y, width: w, height: h } = el;
      return `<polygon points="${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}" ${common}/>`;
    }
    case 'text':
      return renderText(el);
    case 'arrow':
    case 'line':
      return renderLinear(el);
    default:
      throw new Error(`Tipo de elemento não suportado: ${el.type} (${el.id})`);
  }
}

function bounds(elements) {
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const el of elements) {
    const pts = el.points
      ? el.points.map(([px, py]) => [el.x + px, el.y + py])
      : [[el.x, el.y], [el.x + el.width, el.y + el.height]];
    for (const [x, y] of pts) {
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
  }
  return { minX, minY, width: maxX - minX, height: maxY - minY };
}

export function excalidrawToSvg(scene) {
  const elements = (scene.elements ?? []).filter((el) => !el.isDeleted);
  if (elements.length === 0) throw new Error('O diagrama não tem elementos.');
  const b = bounds(elements);
  const width = Math.ceil(b.width + PADDING * 2);
  const height = Math.ceil(b.height + PADDING * 2);
  const background = scene.appState?.viewBackgroundColor ?? '#ffffff';
  const body = elements
    .map((el) => {
      const svg = renderElement(el);
      const opacity = (el.opacity ?? 100) / 100;
      const cx = el.x + el.width / 2;
      const cy = el.y + el.height / 2;
      const attrs = [
        el.angle ? `transform="rotate(${(el.angle * 180) / Math.PI} ${cx} ${cy})"` : '',
        opacity < 1 ? `opacity="${opacity}"` : '',
      ].filter(Boolean).join(' ');
      return attrs ? `<g ${attrs}>${svg}</g>` : svg;
    })
    .join('\n  ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${b.minX - PADDING} ${b.minY - PADDING} ${width} ${height}">
  <rect x="${b.minX - PADDING}" y="${b.minY - PADDING}" width="${width}" height="${height}" fill="${escapeXml(background)}"/>
  ${body}
</svg>
`;
  return { svg, width, height };
}

function chromePath() {
  return process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
}

function main([input, output]) {
  if (!input) {
    console.error('Uso: node scripts/excalidraw-to-png.mjs <entrada.excalidraw> [saida.png]');
    process.exit(2);
  }
  const out = resolve(output ?? input.replace(/\.excalidraw$/, '') + '.png');
  const { svg, width, height } = excalidrawToSvg(JSON.parse(readFileSync(input, 'utf8')));
  const work = mkdtempSync(join(tmpdir(), 'excalidraw-'));
  try {
    const svgFile = join(work, 'diagram.svg');
    writeFileSync(svgFile, svg);
    execFileSync(chromePath(), [
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${join(work, 'profile')}`,
      `--force-device-scale-factor=${SCALE}`,
      `--window-size=${width},${height}`,
      `--screenshot=${out}`,
      pathToFileURL(svgFile).href,
    ], { stdio: ['ignore', 'ignore', 'pipe'], timeout: 60_000 });
  } catch (error) {
    const detail = String(error.stderr ?? error.message)
      .split('\n')
      .filter((line) => line && !line.includes('crashpad'))
      .join('\n');
    console.error(`Falha ao rasterizar com o Chrome (${chromePath()}):\n${detail}`);
    process.exitCode = 1;
    return;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  console.log(`PNG gerado: ${out} (${width * SCALE}×${height * SCALE} px)`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
