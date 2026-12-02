#!/usr/bin/env node
// Converte um diagrama .excalidraw em PNG sem dependências:
// gera um SVG a partir dos elementos e usa o Chrome headless já instalado
// para rasterizá-lo.
//
// Uso: node scripts/excalidraw-to-png.mjs <entrada.excalidraw> [saida.png]
// Variável opcional: CHROME_PATH (caminho do executável do Chrome).
//
// Suporta os elementos usados nos diagramas do projeto: rectangle, ellipse,
// diamond, text e arrow/line. Traço sempre reto (ignora roughness) e
// preenchimento sempre sólido (ignora hachura).
//
// Segurança: cada campo é validado antes de entrar no SVG (números finitos,
// cores #hex ou transparent, textos escapados) e o Chrome abre o SVG como
// <img> numa página com CSP que proíbe scripts, sem tráfego de rede próprio.

import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { QUIET_FLAGS, chromeEnv, chromePath } from './chrome-flags.mjs';

const PADDING = 10;
const SCALE = 2;
const FONTS = {
  1: 'Virgil, "Comic Sans MS", cursive',
  2: 'Helvetica, Arial, sans-serif',
  3: '"Cascadia Code", Menlo, monospace',
};

const escapeXml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);

const COLOR = /^(#[0-9a-f]{3,8}|transparent)$/i;
const LINEAR = new Set(['arrow', 'line']);
const SUPPORTED = new Set(['rectangle', 'ellipse', 'diamond', 'text', ...LINEAR]);

function invalid(el, field) {
  return new Error(`Campo inválido "${field}" no elemento ${el.id ?? el.type}`);
}

function number(el, field, fallback) {
  const value = el[field];
  if (value == null && fallback !== undefined) return fallback;
  if (typeof value !== 'number' || !Number.isFinite(value)) throw invalid(el, field);
  return value;
}

function color(el, field, fallback) {
  const value = el[field] ?? fallback;
  if (typeof value !== 'string' || !COLOR.test(value)) throw invalid(el, field);
  return value;
}

// Copia só os campos usados no desenho, já validados. Nada do arquivo
// original entra no SVG sem passar por aqui.
export function normalizeElement(el) {
  if (!SUPPORTED.has(el.type)) throw new Error(`Tipo de elemento não suportado: ${el.type} (${el.id})`);
  const n = {
    type: el.type,
    id: el.id,
    x: number(el, 'x'),
    y: number(el, 'y'),
    width: number(el, 'width', 0),
    height: number(el, 'height', 0),
    angle: number(el, 'angle', 0),
    opacity: number(el, 'opacity', 100),
    strokeWidth: number(el, 'strokeWidth', 1),
    strokeColor: color(el, 'strokeColor', '#1e1e1e'),
    backgroundColor: color(el, 'backgroundColor', 'transparent'),
    strokeStyle: ['dashed', 'dotted'].includes(el.strokeStyle) ? el.strokeStyle : 'solid',
    roundness: el.roundness ? { type: number(el.roundness, 'type') } : null,
  };
  if (el.type === 'text') {
    Object.assign(n, {
      text: String(el.text ?? ''),
      fontSize: number(el, 'fontSize'),
      fontFamily: number(el, 'fontFamily', 2),
      lineHeight: number(el, 'lineHeight', 1.25),
      textAlign: ['center', 'right'].includes(el.textAlign) ? el.textAlign : 'left',
    });
  }
  if (LINEAR.has(el.type)) {
    const points = el.points;
    if (!Array.isArray(points) || points.length < 2) throw invalid(el, 'points');
    n.points = points.map((p, i) => {
      if (!Array.isArray(p) || p.length < 2) throw invalid(el, `points[${i}]`);
      return [number({ ...p, id: el.id }, 0), number({ ...p, id: el.id }, 1)];
    });
    n.startArrowhead = Boolean(el.startArrowhead);
    n.endArrowhead = Boolean(el.endArrowhead);
  }
  return n;
}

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
      throw new Error(`Tipo de elemento não suportado: ${el.type}`);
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
  const elements = (scene.elements ?? []).filter((el) => !el.isDeleted).map(normalizeElement);
  if (elements.length === 0) throw new Error('O diagrama não tem elementos.');
  const b = bounds(elements);
  const width = Math.ceil(b.width + PADDING * 2);
  const height = Math.ceil(b.height + PADDING * 2);
  const background = color(scene.appState ?? {}, 'viewBackgroundColor', '#ffffff');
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
    // O SVG é aberto como <img>: nesse modo o navegador nunca executa scripts
    // de dentro dele. A página também proíbe scripts por CSP.
    const htmlFile = join(work, 'diagram.html');
    writeFileSync(htmlFile, `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src file:; style-src 'unsafe-inline'">
</head><body style="margin:0"><img src="diagram.svg" width="${width}" height="${height}" alt=""></body></html>`);
    if (existsSync(out)) rmSync(out);
    const result = spawnSync(chromePath(), [
      '--headless',
      '--hide-scrollbars',
      ...QUIET_FLAGS,
      `--user-data-dir=${join(work, 'profile')}`,
      `--force-device-scale-factor=${SCALE}`,
      `--window-size=${width},${height}`,
      `--screenshot=${out}`,
      pathToFileURL(htmlFile).href,
    ], { stdio: ['ignore', 'ignore', 'pipe'], timeout: 60_000, env: chromeEnv(), encoding: 'utf8' });
    if (result.error) throw result.error;
    // O Chrome pode sair com código 0 sem gravar a imagem: confere o arquivo.
    if (result.status !== 0 || !existsSync(out) || statSync(out).size === 0) {
      throw Object.assign(new Error(`o Chrome terminou (código ${result.status}) sem gravar o PNG`), {
        stderr: `${result.stderr}\n(o Chrome terminou com código ${result.status} sem gravar o PNG)`,
      });
    }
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
