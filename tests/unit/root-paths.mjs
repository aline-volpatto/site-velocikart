// A 404.html usa caminhos a partir da raiz ("/assets/…", "/index.html") para
// funcionar em endereços aninhados (VK-017). Os testes que comparam a 404 com o
// index.html tiram a "/" inicial dos caminhos locais em href, src e srcset; o
// teste tests/unit/hardening.test.mjs garante que a 404 não tem caminho relativo.

// "/assets/x" → "assets/x" em href="…", src="…" e em cada item de srcset="…".
// "//host" (protocolo relativo) e URLs absolutas ficam como estão.
export const fromRoot = (html) =>
  html
    .replace(/(\s(?:href|src)=")\/(?!\/)/g, '$1')
    .replace(/(\ssrcset=")([^"]*)"/g, (_, start, list) => `${start}${list.replace(/(^|,\s*)\/(?!\/)/g, '$1')}"`);
