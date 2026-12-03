#!/usr/bin/env bash
# Gera os ativos raster do logo (assets/img/) a partir do vetor oficial
# brand/velocikart-logo-oficial.pdf. Reproduzível e sem dependências:
#   1. node lê o tamanho exato da página (scripts/pdf-box.mjs);
#   2. osascript -l JavaScript (AppKit, nativo do macOS) desenha o PDF a
#      4096 px de altura num bitmap sRGB e reduz em passos de até 2×
#      (scripts/brand-render.js);
#   3. node remove os metadados de cada PNG e deixa só IHDR, sRGB, IDAT e
#      IEND (scripts/png-tools.mjs), validando cada arquivo.
# Tudo é gerado numa pasta temporária; os arquivos só vão para o destino se
# todas as etapas derem certo.
#
# Uso: bash scripts/brand-assets.sh
# Variáveis opcionais (só para comparação; não versionar o resultado):
#   BACKGROUND=black|white  fundo dos ícones e da og-image (padrão: black;
#                           white só como amostra de comparação)
#   OUT_DIR=<pasta>         destino (padrão: assets/img do repositório)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PDF="$ROOT/brand/velocikart-logo-oficial.pdf"
OUT="${OUT_DIR:-$ROOT/assets/img}"
BACKGROUND="${BACKGROUND:-black}"
FILES=(
  logo-40.png logo-40@2x.png logo-54.png logo-54@2x.png
  favicon-32.png apple-touch-icon.png icon-192.png icon-512.png
  og-image.png
)

fail() { echo "brand-assets: $*" >&2; exit 1; }

[[ "$(uname -s)" == "Darwin" ]] || fail "requer macOS (usa AppKit via osascript)."
for tool in osascript node; do
  command -v "$tool" >/dev/null || fail "'$tool' não encontrado."
done
[[ -f "$PDF" ]] || fail "PDF oficial ausente: $PDF"
case "$BACKGROUND" in white | black) ;; *) fail "BACKGROUND inválido: $BACKGROUND (use black ou white)." ;; esac

WORK="$(mktemp -d "${TMPDIR:-/tmp}/brand-assets.XXXXXX")"
trap 'rm -f "$WORK"/*.png; rmdir "$WORK" 2>/dev/null || true' EXIT

read -r PAGE_W PAGE_H < <(node "$ROOT/scripts/pdf-box.mjs" "$PDF")
osascript -l JavaScript "$ROOT/scripts/brand-render.js" "$PDF" "$WORK" "$PAGE_W" "$PAGE_H" "$BACKGROUND"

paths=()
for f in "${FILES[@]}"; do
  [[ -f "$WORK/$f" ]] || fail "não gerado: $f"
  paths+=("$WORK/$f")
done
node "$ROOT/scripts/png-tools.mjs" strip "${paths[@]}"

mkdir -p "$OUT"
for f in "${FILES[@]}"; do mv -f "$WORK/$f" "$OUT/$f"; done

echo "brand-assets: ${#FILES[@]} arquivos em $OUT (fundo $BACKGROUND, sem metadados)."
if [[ "$BACKGROUND" != "black" && -z "${OUT_DIR:-}" ]]; then
  echo "brand-assets: atenção, amostra com fundo $BACKGROUND em assets/img; não versionar (git restore assets/img)." >&2
fi
