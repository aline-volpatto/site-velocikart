// Ativos raster do logo gerados por scripts/brand-assets.sh (VK-003).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readChunks, readHeader, decodePng, stripPng, stripAndVerify, MAX_DIMENSION } from '../../scripts/png-tools.mjs';
import { pdfPageSize } from '../../scripts/pdf-box.mjs';

const root = new URL('../../', import.meta.url);
const img = (name) => readFileSync(new URL(`assets/img/${name}`, root));

// Proporção do vetor oficial (CropBox 894,8986 × 840,7345 pt), pela mesma
// função que o gerador usa.
const PAGE = pdfPageSize(readFileSync(new URL('brand/velocikart-logo-oficial.pdf', root)));
const RATIO = PAGE.width / PAGE.height;

const BRAND_YELLOW = [253, 171, 1]; // #FDAB01 (DESIGN_SYSTEM.md §2)
// Fundo dos ícones e da og-image: preto (decisão da responsável, 03/12/2026).
const BLACK = [0, 0, 0];

const LOGOS = [
  { file: 'logo-40.png', height: 40, width: 43 },
  { file: 'logo-40@2x.png', height: 80, width: 86 },
  { file: 'logo-54.png', height: 54, width: 57 },
  { file: 'logo-54@2x.png', height: 108, width: 114 },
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
  assert.ok(Math.abs(PAGE.width - 894.8986) < 1e-4 && Math.abs(PAGE.height - 840.7345) < 1e-4, JSON.stringify(PAGE));
  assert.ok(Math.abs(RATIO - 1.064) < 0.001, `proporção do PDF ${RATIO}`);
});

test('logos: dimensões exatas e largura proporcional ao PDF (± 1 px)', () => {
  for (const { file, width, height } of LOGOS) {
    const h = readHeader(img(file));
    assert.deepEqual([h.width, h.height], [width, height], file);
    assert.ok(Math.abs(h.width - height * RATIO) <= 1, `${file}: largura ${h.width} ≠ ${height} × ${RATIO}`);
  }
});

test('@2x é exatamente o dobro da versão 1x', () => {
  for (const base of ['logo-40', 'logo-54']) {
    const one = readHeader(img(`${base}.png`));
    const two = readHeader(img(`${base}@2x.png`));
    assert.deepEqual([two.width, two.height], [one.width * 2, one.height * 2], base);
  }
});

test('ícones e og-image: dimensões exatas', () => {
  for (const { file, width, height } of BACKGROUND_ASSETS) {
    const h = readHeader(img(file));
    assert.deepEqual([h.width, h.height], [width, height], file);
  }
});

test('chunks exatamente IHDR, sRGB, IDAT+, IEND (sem metadados)', () => {
  for (const { file } of ALL) {
    const types = readChunks(img(file)).map((c) => c.type).join(' ');
    assert.match(types, /^IHDR sRGB (IDAT )+IEND$/, `${file}: ${types}`);
  }
});

test('peso razoável por arquivo', () => {
  for (const { file, maxBytes } of ALL) {
    const size = img(file).length;
    assert.ok(size <= maxBytes, `${file}: ${size} B > ${maxBytes} B`);
  }
});

// Cor cromática mais frequente entre os pixels opacos (ignora neutros: o
// preto do desenho e do fundo).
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

// O logo só tem amarelo e preto, e o fundo dos ícones é preto. Logo, todo
// pixel opaco precisa ser t × #FDAB01 (0 ≤ t ≤ 1): B ≤ 2, G nunca acima do
// oficial (+2) e G/R na razão 171/253 (± 3, folga de arredondamento; o
// máximo medido é 2,42). Pega halo de filtros com sobre-oscilação
// (Lanczos), que clareava o amarelo até G=193, e qualquer desvio de matiz.
test('todo pixel opaco é mistura de #FDAB01 e preto, sem halo mais claro', () => {
  const [yr, yg] = BRAND_YELLOW;
  for (const { file } of ALL) {
    const { pixels } = decodePng(img(file));
    for (let i = 0; i < pixels.length; i += 4) {
      const [r, g, b, a] = pixels.subarray(i, i + 4);
      if (a !== 255) continue;
      const where = `${file}: pixel ${[r, g, b]}`;
      assert.ok(b <= 2, `${where} (azul)`);
      assert.ok(g <= yg + 2, `${where} (amarelo mais claro que o oficial)`);
      assert.ok(Math.abs(g - (r * yg) / yr) <= 3, `${where} (fora da mistura amarelo/preto)`);
    }
  }
});

// Caixa dos pixels que não são o fundo preto. O logo tem partes pretas
// internas, mas a borda externa é amarela, então a caixa é a do logo.
function contentBox({ width, height, pixels }) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (pixels[i] === 0 && pixels[i + 1] === 0 && pixels[i + 2] === 0) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
  return { w: x1 - x0 + 1, h: y1 - y0 + 1, left: x0, right: width - 1 - x1, top: y0, bottom: height - 1 - y1 };
}

test('ícones e og-image: fundo preto opaco e logo inteiro, sem tocar as bordas', () => {
  for (const { file } of BACKGROUND_ASSETS) {
    const decoded = decodePng(img(file));
    const { width, height, pixels } = decoded;
    for (let i = 0; i < pixels.length; i += 4) assert.equal(pixels[i + 3], 255, `${file}: pixel transparente`);
    const px = (x, y) => [...pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 3)];
    for (let x = 0; x < width; x++) {
      for (const y of [0, height - 1]) assert.deepEqual(px(x, y), BLACK, `${file}: borda (${x},${y}) não é preta`);
    }
    for (let y = 0; y < height; y++) {
      for (const x of [0, width - 1]) assert.deepEqual(px(x, y), BLACK, `${file}: borda (${x},${y}) não é preta`);
    }
    const box = contentBox(decoded);
    for (const side of ['left', 'right', 'top', 'bottom']) assert.ok(box[side] >= 1, `${file}: logo encosta em ${side}`);
  }
});

test('ícones e og-image: logo com a proporção do PDF e centralizado (± 1 px)', () => {
  for (const { file } of BACKGROUND_ASSETS) {
    const box = contentBox(decodePng(img(file)));
    assert.ok(Math.abs(box.w - box.h * RATIO) <= 1, `${file}: caixa ${box.w} × ${box.h}`);
    assert.ok(Math.abs(box.left - box.right) <= 1, `${file}: horizontal ${box.left} / ${box.right}`);
    assert.ok(Math.abs(box.top - box.bottom) <= 1, `${file}: vertical ${box.top} / ${box.bottom}`);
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

// --- png-tools: limpeza e PNG malformado -------------------------------

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return (c ^ 0xffffffff) >>> 0;
}

// Chunk com CRC calculado de forma independente da implementação testada.
function makeChunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
function ihdr(width, height) {
  const d = Buffer.alloc(13);
  d.writeUInt32BE(width, 0);
  d.writeUInt32BE(height, 4);
  d[8] = 8; // bitDepth
  d[9] = 6; // RGBA
  return makeChunk('IHDR', d);
}
const IEND = makeChunk('IEND', Buffer.alloc(0));
const FAVICON = img('favicon-32.png');
const IHDR_END = 8 + 12 + 13; // assinatura + IHDR completo

test('stripPng remove chunks auxiliares e preserva a imagem', () => {
  const withText = Buffer.concat([
    FAVICON.subarray(0, IHDR_END), makeChunk('tEXt', Buffer.from('Software\0teste', 'latin1')), FAVICON.subarray(IHDR_END),
  ]);
  assert.ok(readChunks(withText).some((c) => c.type === 'tEXt'));
  const stripped = stripAndVerify(withText);
  assert.ok(!readChunks(stripped).some((c) => c.type === 'tEXt'));
  assert.deepEqual(readChunks(stripped)[0], readChunks(FAVICON)[0]);
  assert.ok(decodePng(stripped).pixels.equals(decodePng(FAVICON).pixels));
});

test('PNG malformado: truncado, sem IEND ou com lixo depois dele', () => {
  assert.throws(() => readChunks(FAVICON.subarray(0, FAVICON.length - 20)), /PNG truncado/);
  assert.throws(() => readChunks(FAVICON.subarray(0, IHDR_END + 6)), /PNG truncado/);
  // Comprimento declarado maior que o arquivo.
  const huge = Buffer.from(FAVICON);
  huge.writeUInt32BE(0x7fffffff, IHDR_END);
  assert.throws(() => readChunks(huge), /PNG truncado/);
  assert.throws(() => readChunks(FAVICON.subarray(0, FAVICON.length - 12)), /sem IEND/);
  assert.throws(() => readChunks(Buffer.concat([FAVICON, Buffer.from([0])])), /depois do IEND/);
  assert.throws(() => readChunks(Buffer.from('não é png')), /Não é um PNG/);
});

test('PNG malformado: IHDR ausente, fora do lugar ou com tamanho errado', () => {
  assert.throws(() => readChunks(Buffer.concat([SIG, IEND])), /primeiro chunk precisa ser IHDR/);
  assert.throws(() => readChunks(Buffer.concat([SIG, makeChunk('IHDR', Buffer.alloc(12)), IEND])), /IHDR com 13 bytes/);
  const textFirst = Buffer.concat([SIG, makeChunk('tEXt', Buffer.from('a\0b')), FAVICON.subarray(8)]);
  assert.throws(() => readChunks(textFirst), /primeiro chunk precisa ser IHDR/);
});

test('PNG malformado: CRC inválido', () => {
  const bad = Buffer.from(FAVICON);
  bad[IHDR_END - 1] ^= 0xff;
  assert.throws(() => readChunks(bad), /CRC inválido/);
});

test('PNG malformado: dimensões zero ou acima de 8192', () => {
  for (const [w, h] of [[0, 1], [1, 0], [MAX_DIMENSION + 1, 1], [1, 0xffffffff]]) {
    assert.throws(() => readHeader(Buffer.concat([SIG, ihdr(w, h), IEND])), /Dimensão fora do limite/, `${w}×${h}`);
  }
  assert.doesNotThrow(() => readHeader(Buffer.concat([SIG, ihdr(MAX_DIMENSION, 1), IEND])));
});

test('PNG malformado: IDAT maior ou menor que a imagem declarada', async () => {
  const { deflateSync } = await import('node:zlib');
  const rows = 2 * (2 * 4 + 1); // 2×2 RGBA: 2 linhas de (1 filtro + 8 bytes)
  const png = (raw) => Buffer.concat([SIG, ihdr(2, 2), makeChunk('IDAT', deflateSync(raw)), IEND]);
  assert.equal(decodePng(png(Buffer.alloc(rows))).pixels.length, 16);
  // Bomba de descompressão: muito mais dados do que 2×2 pixels.
  assert.throws(() => decodePng(png(Buffer.alloc(10 * 1024 * 1024))), { code: 'ERR_BUFFER_TOO_LARGE' });
  assert.throws(() => decodePng(png(Buffer.alloc(rows - 1))), /esperado 18/);
  assert.throws(() => decodePng(Buffer.concat([SIG, ihdr(2, 2), IEND])), /sem IDAT/);
});

test('CLI strip não grava nada se algum arquivo for inválido', async (t) => {
  const { mkdtempSync, rmSync, writeFileSync: write, readFileSync: read } = await import('node:fs');
  const { join } = await import('node:path');
  const { tmpdir } = await import('node:os');
  const { spawnSync } = await import('node:child_process');
  const dir = mkdtempSync(join(tmpdir(), 'png-tools-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const good = join(dir, 'bom.png');
  const bad = join(dir, 'ruim.png');
  const withText = Buffer.concat([
    FAVICON.subarray(0, IHDR_END), makeChunk('tEXt', Buffer.from('a\0b')), FAVICON.subarray(IHDR_END),
  ]);
  write(good, withText);
  write(bad, FAVICON.subarray(0, 40));
  const cli = new URL('scripts/png-tools.mjs', root).pathname;
  const run = spawnSync(process.execPath, [cli, 'strip', good, bad], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /ruim\.png: PNG truncado/);
  assert.ok(read(good).equals(withText), 'o arquivo válido foi regravado mesmo com erro no outro');
  const ok = spawnSync(process.execPath, [cli, 'strip', good], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stderr);
  assert.ok(read(good).equals(stripPng(withText)));
});
