// Ativos raster do logo gerados por scripts/brand-assets.sh (VK-003).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readChunks, readHeader, decodePng, stripPng } from '../../scripts/png-tools.mjs';

const root = new URL('../../', import.meta.url);
const img = (name) => readFileSync(new URL(`assets/img/${name}`, root));

// Proporção do vetor oficial, lida do CropBox do PDF (894,8986 × 840,7345 pt).
function pdfRatio() {
  const text = readFileSync(new URL('brand/velocikart-logo-oficial.pdf', root)).toString('latin1');
  const box = /\/CropBox\s*\[([^\]]+)\]/.exec(text) || /\/MediaBox\s*\[([^\]]+)\]/.exec(text);
  const [x0, y0, x1, y1] = box[1].trim().split(/\s+/).map(Number);
  return (x1 - x0) / (y1 - y0);
}
const RATIO = pdfRatio();

const BRAND_YELLOW = [253, 171, 1]; // #FDAB01 (DESIGN_SYSTEM.md §2)
const WHITE = [255, 255, 255];

const LOGOS = [
  { file: 'logo-40.png', height: 40 },
  { file: 'logo-40@2x.png', height: 80 },
  { file: 'logo-54.png', height: 54 },
  { file: 'logo-54@2x.png', height: 108 },
];
const BACKGROUND_ASSETS = [
  { file: 'favicon-32.png', width: 32, height: 32, maxBytes: 4 * 1024 },
  { file: 'apple-touch-icon.png', width: 180, height: 180, maxBytes: 40 * 1024 },
  { file: 'icon-192.png', width: 192, height: 192, maxBytes: 40 * 1024 },
  { file: 'icon-512.png', width: 512, height: 512, maxBytes: 150 * 1024 },
  { file: 'og-image.png', width: 1200, height: 630, maxBytes: 200 * 1024 },
];
const ALL = [...LOGOS.map((l) => ({ ...l, maxBytes: 20 * 1024 })), ...BACKGROUND_ASSETS];

test('a proporção do PDF oficial confere com o Design System (≈ 1,064:1)', () => {
  assert.ok(Math.abs(RATIO - 1.064) < 0.001, `proporção do PDF ${RATIO}`);
});

test('logos: altura nominal exata e largura proporcional ao PDF (± 1 px)', () => {
  for (const { file, height } of LOGOS) {
    const h = readHeader(img(file));
    assert.equal(h.height, height, `${file}: altura`);
    assert.ok(Math.abs(h.width - height * RATIO) <= 1, `${file}: largura ${h.width} ≠ ${height} × ${RATIO}`);
  }
});

test('@2x tem o dobro da versão 1x (± 1 px)', () => {
  for (const base of ['logo-40', 'logo-54']) {
    const one = readHeader(img(`${base}.png`));
    const two = readHeader(img(`${base}@2x.png`));
    assert.equal(two.height, one.height * 2);
    assert.ok(Math.abs(two.width - one.width * 2) <= 1, `${base}: ${two.width} vs ${one.width}`);
  }
});

test('ícones e og-image: dimensões exatas', () => {
  for (const { file, width, height } of BACKGROUND_ASSETS) {
    const h = readHeader(img(file));
    assert.deepEqual([h.width, h.height], [width, height], file);
  }
});

test('nenhum PNG carrega metadados (tEXt, iTXt, zTXt, eXIf, tIME, iCCP)', () => {
  for (const { file } of ALL) {
    const types = readChunks(img(file)).map((c) => c.type);
    for (const meta of ['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME', 'iCCP']) {
      assert.ok(!types.includes(meta), `${file} contém ${meta}`);
    }
    assert.ok(types.includes('sRGB'), `${file} sem chunk sRGB`);
  }
});

test('peso razoável por arquivo', () => {
  for (const { file, maxBytes } of ALL) {
    const size = img(file).length;
    assert.ok(size <= maxBytes, `${file}: ${size} B > ${maxBytes} B`);
  }
});

// Cor cromática mais frequente entre os pixels opacos (ignora neutros:
// preto do desenho, branco do fundo e cinzas de antisserrilhado).
function dominantChromatic({ pixels }) {
  const counts = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b, a] = pixels.subarray(i, i + 4);
    if (a !== 255 || (r === g && g === b)) continue;
    const key = (r << 16) | (g << 8) | b;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const [key] = [...counts].sort((x, y) => y[1] - x[1])[0];
  return [key >> 16, (key >> 8) & 0xff, key & 0xff];
}

test('o amarelo dominante é o #FDAB01 oficial (± 2 por canal)', () => {
  for (const { file } of ALL) {
    const color = dominantChromatic(decodePng(img(file)));
    color.forEach((c, i) => {
      assert.ok(Math.abs(c - BRAND_YELLOW[i]) <= 2, `${file}: dominante ${color} ≠ ${BRAND_YELLOW}`);
    });
  }
});

// Pixels sem branco na mistura (B ≤ 3) são amarelo, preto ou mistura dos
// dois; o verde nunca pode passar do oficial. Pega halo de filtros com
// sobre-oscilação (Lanczos), que clareava o amarelo até G=193.
test('a redução não cria amarelo mais claro que o oficial', () => {
  for (const { file } of ALL) {
    const { pixels } = decodePng(img(file));
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] !== 255 || pixels[i + 2] > 3) continue;
      assert.ok(pixels[i + 1] <= BRAND_YELLOW[1] + 2, `${file}: pixel ${[...pixels.subarray(i, i + 3)]}`);
    }
  }
});

test('ícones e og-image: fundo branco opaco e logo inteiro, sem tocar as bordas', () => {
  for (const { file } of BACKGROUND_ASSETS) {
    const { width, height, pixels } = decodePng(img(file));
    const px = (x, y) => [...pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];
    for (let i = 0; i < pixels.length; i += 4) assert.equal(pixels[i + 3], 255, `${file}: pixel transparente`);
    for (let x = 0; x < width; x++) {
      for (const y of [0, height - 1]) assert.deepEqual(px(x, y), [...WHITE, 255], `${file}: borda (${x},${y})`);
    }
    for (let y = 0; y < height; y++) {
      for (const x of [0, width - 1]) assert.deepEqual(px(x, y), [...WHITE, 255], `${file}: borda (${x},${y})`);
    }
  }
});

test('logos têm fundo transparente nos cantos (triângulo invertido)', () => {
  for (const { file } of LOGOS) {
    const { width, height, pixels } = decodePng(img(file));
    for (const [x, y] of [[0, height - 1], [width - 1, height - 1]]) {
      assert.equal(pixels[(y * width + x) * 4 + 3], 0, `${file}: canto (${x},${y}) não é transparente`);
    }
  }
});

test('stripPng remove chunks auxiliares e preserva a imagem', () => {
  const original = img('favicon-32.png');
  const ihdr = readChunks(original)[0];
  // Injeta um tEXt (com CRC calculado de forma independente) e confere que
  // ele some e os pixels não mudam.
  const withText = injectChunk(original, 'tEXt', Buffer.from('Software\0teste', 'latin1'));
  assert.ok(readChunks(withText).some((c) => c.type === 'tEXt'));
  const stripped = stripPng(withText);
  assert.ok(!readChunks(stripped).some((c) => c.type === 'tEXt'));
  assert.deepEqual(readChunks(stripped)[0], ihdr);
  assert.ok(decodePng(stripped).pixels.equals(decodePng(original).pixels));
});

function injectChunk(png, type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'latin1');
  const body = Buffer.concat([head.subarray(4), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  const ihdrEnd = 8 + 12 + 13; // assinatura + IHDR completo
  return Buffer.concat([png.subarray(0, ihdrEnd), head, data, crc, png.subarray(ihdrEnd)]);
}

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return (c ^ 0xffffffff) >>> 0;
}
