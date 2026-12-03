// Servidor estático mínimo para os testes e2e. Escuta só em 127.0.0.1,
// numa porta livre escolhida pelo sistema, e nunca serve arquivos ocultos
// (.git/, .claude/, .env etc.) nem caminhos fora da raiz do site, inclusive
// por link simbólico.
//
// Como a Netlify (VK-017), um caminho inexistente recebe o 404.html da raiz,
// com status 404. Opcional: `headers` (ex.: loadSiteHeaders(root), de
// netlify-headers.mjs) acrescenta headers a todas as respostas.

import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

// Converte o caminho da URL num arquivo dentro de `root`, ou devolve null
// quando o caminho é inválido, oculto ou escapa da raiz.
export function resolveSafePath(root, urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split(/[?#]/)[0]);
  } catch {
    return null;
  }
  if (!decoded.startsWith('/') || decoded.includes('\0') || decoded.includes('\\')) return null;
  const segments = decoded.split('/').filter(Boolean);
  if (segments.some((s) => s.startsWith('.'))) return null; // ocultos, "." e ".."
  const base = resolve(root);
  const file = resolve(base, ...segments);
  if (file !== base && !file.startsWith(base + sep)) return null;
  return decoded.endsWith('/') ? join(file, 'index.html') : file;
}

// Confirma, seguindo links simbólicos, que o arquivo real fica dentro da raiz.
export async function isInsideRoot(root, file) {
  try {
    const [realRoot, realFile] = await Promise.all([realpath(root), realpath(file)]);
    return realFile === realRoot || realFile.startsWith(realRoot + sep);
  } catch {
    return false;
  }
}

export function startServer({ root = '.', port = 0, headers = {} } = {}) {
  const server = createServer(async (req, res) => {
    const send = (status, body, type = 'text/plain; charset=utf-8') => {
      // Os headers opcionais vêm primeiro: não sobrescrevem Content-Type nem nosniff.
      res.writeHead(status, {
        ...headers,
        'Content-Type': type,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    const notFound = async () => {
      try {
        send(404, await readFile(join(root, '404.html')), TYPES['.html']);
      } catch {
        send(404, 'Não encontrado');
      }
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Método não permitido');
    let file = resolveSafePath(root, req.url ?? '/');
    if (!file) return notFound();
    let body;
    try {
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      if (!(await isInsideRoot(root, file))) return notFound();
      body = await readFile(file);
    } catch {
      return notFound();
    }
    send(200, body, TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream');
  });
  return new Promise((resolvePromise, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      const { port: actual } = server.address();
      resolvePromise({
        url: `http://127.0.0.1:${actual}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}
