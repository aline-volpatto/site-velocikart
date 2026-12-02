#!/usr/bin/env bash
# Gera os ativos raster do logo (assets/img/) a partir do vetor oficial
# brand/velocikart-logo-oficial.pdf. Reproduzível e sem dependências:
#   1. osascript -l JavaScript (AppKit, nativo do macOS) desenha o PDF a
#      4096 px de altura num bitmap sRGB e reduz em passos de até 2×
#      (scripts/brand-render.js);
#   2. node (já exigido pelo projeto) remove os metadados de cada PNG e deixa
#      só os chunks de imagem + sRGB (scripts/png-tools.mjs).
# Cor, desenho e proporção do logo não mudam; só há escala uniforme.
#
# Uso: scripts/brand-assets.sh   (ou: bash scripts/brand-assets.sh)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PDF="$ROOT/brand/velocikart-logo-oficial.pdf"
OUT="$ROOT/assets/img"
FILES=(
  logo-40.png logo-40@2x.png logo-54.png logo-54@2x.png
  favicon-32.png apple-touch-icon.png icon-192.png icon-512.png
  og-image.png
)

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "brand-assets: requer macOS (usa AppKit via osascript)." >&2
  exit 1
fi
for tool in osascript node; do
  command -v "$tool" >/dev/null || { echo "brand-assets: '$tool' não encontrado." >&2; exit 1; }
done
[[ -f "$PDF" ]] || { echo "brand-assets: PDF oficial ausente: $PDF" >&2; exit 1; }

mkdir -p "$OUT"
osascript -l JavaScript "$ROOT/scripts/brand-render.js" "$PDF" "$OUT"

paths=()
for f in "${FILES[@]}"; do
  [[ -f "$OUT/$f" ]] || { echo "brand-assets: não gerado: $f" >&2; exit 1; }
  paths+=("$OUT/$f")
done
node "$ROOT/scripts/png-tools.mjs" strip "${paths[@]}"

echo "brand-assets: ${#FILES[@]} arquivos em assets/img/ (sem metadados)."
