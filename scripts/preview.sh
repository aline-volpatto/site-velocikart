#!/bin/sh
# Preview local do site Velocikart.
# Escuta somente em 127.0.0.1 (não fica exposto na rede). Sem dependências: usa o Python do sistema.
# Uso: sh scripts/preview.sh [porta]   (padrão: 8080)
set -eu
PORT="${1:-8080}"
cd "$(dirname "$0")/.."
echo "Preview: http://127.0.0.1:${PORT}/  (Ctrl+C para parar)"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
