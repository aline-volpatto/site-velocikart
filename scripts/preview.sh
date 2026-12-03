#!/bin/sh
# Preview local do site Velocikart.
# Escuta somente em 127.0.0.1 (não fica exposto na rede). Sem dependências: usa o Python do sistema.
# Envia Cache-Control: no-store, para o navegador nunca mostrar CSS ou JS antigos
# depois de uma mudança (VK-019).
# Uso: sh scripts/preview.sh [porta]   (padrão: 8080)
set -eu
PORT="${1:-8080}"
cd "$(dirname "$0")/.."
echo "Preview: http://127.0.0.1:${PORT}/  (Ctrl+C para parar)"
exec python3 -I -c '
import http.server, sys

class NoStoreHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), NoStoreHandler).serve_forever()
' "$PORT"
