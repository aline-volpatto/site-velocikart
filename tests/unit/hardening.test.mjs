// Regras estáticas de hardening (VK-017) nas três páginas, lidas como texto:
// - nenhum código executável inline (TECHNICAL_SPEC §13.1), para a CSP
//   script-src 'self' valer sem 'unsafe-inline';
// - a 404.html só com caminhos a partir da raiz, para funcionar em /a/b/c.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const PAGES = ['index.html', 'privacidade.html', '404.html'];

const withoutComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '');

// Lista os problemas de código inline de um HTML (vazia = ok).
function inlineCodeIssues(html) {
  const source = withoutComments(html);
  const issues = [];
  for (const [, attrs, body] of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const type = /\stype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1]?.toLowerCase();
    if (/\ssrc\s*=/i.test(attrs)) {
      if (body.trim() !== '') issues.push(`<script src> com conteúdo inline: <script${attrs}>`);
    } else if (type !== 'application/ld+json') {
      issues.push(`<script> inline (type=${type ?? 'ausente'}): <script${attrs}>`);
    }
  }
  for (const [tag] of source.matchAll(/<[a-z][^\s>/]*(?:[\s/][^>]*)?>/gi)) {
    const handler = /[\s"'/]on[a-z]+\s*=/i.exec(tag);
    if (handler) issues.push(`atributo de evento: ${tag.slice(0, 80)}`);
  }
  for (const [match] of source.matchAll(/javascript\s*:/gi)) issues.push(`URL ${match}`);
  return issues;
}

for (const page of PAGES) {
  test(`${page}: nenhum script inline executável, atributo on* ou javascript:`, () => {
    assert.deepEqual(inlineCodeIssues(read(page)), []);
  });
}

test('controle: o verificador pega cada forma de código inline', () => {
  const bad = [
    '<script>alert(1)</script>',
    '<script type="module">import "x";</script>',
    '<script type="text/javascript">x()</script>',
    '<SCRIPT>x()</SCRIPT>',
    '<script src="/a.js">x()</script>',
    '<img src="a.png" onerror="x()">',
    '<body ONLOAD="x()">',
    '<a href="#" onclick = "x()">a</a>',
    '<svg><circle/onload="x()"/></svg>',
    '<a href="javascript:void(0)">a</a>',
    '<a href="JavaScript :x()">a</a>',
  ];
  for (const html of bad) assert.notDeepEqual(inlineCodeIssues(html), [], html);
});

test('controle: o verificador aceita o que a regra permite', () => {
  const good = [
    '<script src="/assets/js/theme-init.js"></script>',
    '<script type="module" src="assets/js/nav.js"></script>',
    '<script type="application/ld+json">{"@type":"Place"}</script>',
    '<!-- <a onclick="x()">comentário</a> javascript: -->',
    '<p>Ponto de encontro: online, onde e quando quiser.</p>',
    '<a class="online" data-one="1" href="/index.html">a</a>',
  ];
  for (const html of good) assert.deepEqual(inlineCodeIssues(html), [], html);
});

// ---------- 404 em endereços aninhados ----------
test('404.html: todo caminho local é a partir da raiz ("/…") ou âncora ("#…")', () => {
  const html = withoutComments(read('404.html'));
  const refs = [
    ...[...html.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/\ssrcset="([^"]*)"/g)].flatMap((m) => m[1].split(',').map((item) => item.trim().split(/\s+/)[0])),
  ];
  const local = refs.filter((url) => !/^[a-z][a-z0-9+.-]*:/i.test(url));
  assert.ok(local.length > 20, `caminhos locais: ${local.length}`);
  assert.deepEqual(local.filter((url) => !/^(?:\/(?!\/)|#)/.test(url)), []);
});

test('404.html: sem <base>; os caminhos a partir da raiz dispensam a base', () => {
  assert.doesNotMatch(read('404.html'), /<base\b/i);
});
