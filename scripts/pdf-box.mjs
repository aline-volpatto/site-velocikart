// Tamanho da página do PDF oficial do logo, em pontos. Implementação única,
// usada pelo gerador (scripts/brand-assets.sh passa o resultado ao
// scripts/brand-render.js) e pelos testes.
//
// Por que não usar o NSPDFImageRep.bounds do AppKit: ele arredonda para
// pontos inteiros (895 × 841), o que mudaria a proporção em 0,02%.
//
// Limitação: é uma leitura textual, não um parser de PDF. Vale para o PDF
// oficial, que tem uma página só, sem object stream (o dicionário da página
// fica em texto) e com a caixa em números literais. Usa o primeiro /CropBox
// e, na falta dele, o primeiro /MediaBox. Outro PDF pode exigir revisão.
//
// CLI: node scripts/pdf-box.mjs <arquivo.pdf>  → imprime "largura altura"
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function pdfPageSize(buf) {
  const text = buf.toString('latin1');
  const box = /\/CropBox\s*\[([^\]]+)\]/.exec(text) || /\/MediaBox\s*\[([^\]]+)\]/.exec(text);
  if (!box) throw new Error('PDF sem /CropBox nem /MediaBox legível');
  const nums = box[1].trim().split(/\s+/).map(Number);
  if (nums.length !== 4 || nums.some((n) => !Number.isFinite(n))) throw new Error(`Caixa inválida: ${box[1]}`);
  const [x0, y0, x1, y1] = nums;
  const width = x1 - x0;
  const height = y1 - y0;
  if (width <= 0 || height <= 0) throw new Error(`Caixa vazia: ${box[1]}`);
  return { width, height };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error('Uso: node scripts/pdf-box.mjs <arquivo.pdf>');
    process.exit(2);
  }
  const { width, height } = pdfPageSize(readFileSync(file));
  console.log(`${width} ${height}`);
}
