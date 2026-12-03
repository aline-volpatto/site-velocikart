// Leitura do arquivo _headers no formato da Netlify (VK-017), para os testes
// aplicarem os mesmos headers da publicação. Formato:
//   # comentário
//   /caminho
//     Nome: valor
// Uma linha sem recuo abre um bloco de caminho; as linhas recuadas seguintes
// são os headers desse bloco. Erros de sintaxe lançam exceção com o número da linha.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const HEADER_NAME = /^[A-Za-z0-9-]+$/;

// Devolve [{ path, headers: { Nome: valor } }], na ordem do arquivo.
export function parseNetlifyHeaders(text) {
  const blocks = [];
  let current = null;
  text.split(/\r?\n/).forEach((line, index) => {
    const where = `_headers, linha ${index + 1}`;
    if (line.trim() === '' || line.trim().startsWith('#')) return;
    if (!/^\s/.test(line)) {
      const path = line.trim();
      if (!path.startsWith('/') || /\s/.test(path)) throw new Error(`${where}: caminho inválido "${path}"`);
      current = { path, headers: {} };
      blocks.push(current);
      return;
    }
    if (!current) throw new Error(`${where}: header fora de um bloco de caminho`);
    const colon = line.indexOf(':');
    if (colon === -1) throw new Error(`${where}: esperado "Nome: valor"`);
    const name = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    if (!HEADER_NAME.test(name)) throw new Error(`${where}: nome de header inválido "${name}"`);
    if (value === '') throw new Error(`${where}: header "${name}" sem valor`);
    if (Object.keys(current.headers).some((n) => n.toLowerCase() === name.toLowerCase())) {
      throw new Error(`${where}: header "${name}" repetido no bloco ${current.path}`);
    }
    current.headers[name] = value;
  });
  return blocks;
}

// Script para page.addInitScript: registra em window.__violations, antes de
// qualquer script da página, cada violação de CSP como "diretiva recurso".
export const RECORD_VIOLATIONS = `
  window.__violations = [];
  document.addEventListener('securitypolicyviolation', (e) => {
    window.__violations.push(e.effectiveDirective + ' ' + (e.blockedURI || 'inline'));
  }, true);`;

// Headers do bloco /* do _headers na raiz do site.
export function loadSiteHeaders(root) {
  const blocks = parseNetlifyHeaders(readFileSync(join(root, '_headers'), 'utf8'));
  const all = blocks.find((block) => block.path === '/*');
  if (!all) throw new Error('_headers: bloco /* ausente');
  return all.headers;
}
