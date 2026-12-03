// Leitura, validação e limpeza de PNG sem dependências (só node:zlib).
// Usado por scripts/brand-assets.sh (limpeza de metadados) e pelos testes.
//
// CLI: node scripts/png-tools.mjs strip <arquivo.png>...
//   Valida todos os arquivos e só então regrava cada um só com os chunks
//   necessários para exibir a imagem (IHDR, PLTE, tRNS, IDAT, IEND) mais um
//   chunk sRGB, que declara o espaço de cor sem embutir perfil ICC. Remove
//   texto, data, EXIF, iCCP, pHYs etc. Se algum arquivo for inválido, nada
//   é gravado.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const KEEP = new Set(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND']);
export const MAX_DIMENSION = 8192;

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Lista os chunks: [{ type, data }]. Valida assinatura, limites, CRC, IHDR
 * de 13 bytes como primeiro chunk e IEND como último.
 */
export function readChunks(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(SIGNATURE)) throw new Error('Não é um PNG');
  const chunks = [];
  let pos = 8;
  while (pos < buf.length) {
    if (pos + 12 > buf.length) throw new Error('PNG truncado');
    const length = buf.readUInt32BE(pos);
    if (pos + 12 + length > buf.length) throw new Error('PNG truncado');
    const type = buf.toString('latin1', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + length);
    const crc = buf.readUInt32BE(pos + 8 + length);
    if (crc !== crc32(buf.subarray(pos + 4, pos + 8 + length))) throw new Error(`CRC inválido em ${type}`);
    if (chunks.length === 0 && (type !== 'IHDR' || length !== 13)) {
      throw new Error('O primeiro chunk precisa ser IHDR com 13 bytes');
    }
    chunks.push({ type, data });
    pos += 12 + length;
    if (type === 'IEND') break;
  }
  if (chunks.length === 0 || chunks.at(-1).type !== 'IEND') throw new Error('PNG truncado: sem IEND');
  if (pos !== buf.length) throw new Error('Dados depois do IEND');
  return chunks;
}

/** Dados do IHDR, com dimensões entre 1 e MAX_DIMENSION. */
export function readHeader(buf) {
  const d = readChunks(buf)[0].data;
  const header = {
    width: d.readUInt32BE(0),
    height: d.readUInt32BE(4),
    bitDepth: d[8],
    colorType: d[9],
    interlace: d[12],
  };
  for (const side of ['width', 'height']) {
    if (header[side] < 1 || header[side] > MAX_DIMENSION) {
      throw new Error(`Dimensão fora do limite (${side} = ${header[side]}, máximo ${MAX_DIMENSION})`);
    }
  }
  return header;
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/** Devolve um PNG só com os chunks essenciais + sRGB (intenção perceptual). */
export function stripPng(buf) {
  const parts = [SIGNATURE];
  for (const { type, data } of readChunks(buf)) {
    if (!KEEP.has(type)) continue;
    parts.push(chunk(type, data));
    if (type === 'IHDR') parts.push(chunk('sRGB', Buffer.from([0])));
  }
  return Buffer.concat(parts);
}

const paeth = (a, b, c) => {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/**
 * Decodifica PNG de 8 bits, não entrelaçado, RGB ou RGBA (o que o gerador
 * produz). Retorna { width, height, channels, pixels } com pixels em RGBA.
 */
export function decodePng(buf) {
  const { width, height, bitDepth, colorType, interlace } = readHeader(buf);
  const channels = { 2: 3, 6: 4 }[colorType];
  if (bitDepth !== 8 || !channels || interlace !== 0) {
    throw new Error(`Formato não suportado (bitDepth ${bitDepth}, colorType ${colorType}, interlace ${interlace})`);
  }
  const stride = width * channels;
  const expected = height * (stride + 1);
  const idat = Buffer.concat(readChunks(buf).filter((c) => c.type === 'IDAT').map((c) => c.data));
  if (idat.length === 0) throw new Error('PNG sem IDAT');
  // maxOutputLength limita a descompressão ao tamanho da imagem declarada
  // (proteção contra bomba de descompressão).
  const raw = inflateSync(idat, { maxOutputLength: expected });
  if (raw.length !== expected) throw new Error(`IDAT com ${raw.length} bytes; esperado ${expected}`);
  const out = Buffer.alloc(width * height * channels);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const row = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? out[row + x - channels] : 0;
      const b = y > 0 ? out[row - stride + x] : 0;
      const c = x >= channels && y > 0 ? out[row - stride + x - channels] : 0;
      const pred = [0, a, b, (a + b) >> 1, paeth(a, b, c)][filter];
      if (pred === undefined) throw new Error(`Filtro inválido ${filter}`);
      out[row + x] = (line[x] + pred) & 0xff;
    }
  }
  const pixels = Buffer.alloc(width * height * 4);
  for (let i = 0, j = 0; i < out.length; i += channels, j += 4) {
    pixels[j] = out[i];
    pixels[j + 1] = out[i + 1];
    pixels[j + 2] = out[i + 2];
    pixels[j + 3] = channels === 4 ? out[i + 3] : 255;
  }
  return { width, height, channels, pixels };
}

/**
 * Limpa e valida: o resultado precisa decodificar e ter os mesmos pixels do
 * original. Lança erro em caso de PNG malformado.
 */
export function stripAndVerify(buf) {
  const stripped = stripPng(buf);
  if (!decodePng(stripped).pixels.equals(decodePng(buf).pixels)) throw new Error('A limpeza alterou os pixels');
  return stripped;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, ...files] = process.argv.slice(2);
  if (command !== 'strip' || files.length === 0) {
    console.error('Uso: node scripts/png-tools.mjs strip <arquivo.png>...');
    process.exit(2);
  }
  // Valida tudo antes de gravar qualquer arquivo.
  const results = files.map((file) => {
    try {
      return { file, data: stripAndVerify(readFileSync(file)) };
    } catch (error) {
      console.error(`png-tools: ${file}: ${error.message}`);
      process.exit(1);
    }
  });
  for (const { file, data } of results) writeFileSync(file, data);
}
