// Regras estáticas de hardening (VK-017) nas três páginas, lidas como texto:
// - nenhum código executável inline (TECHNICAL_SPEC §13.1), para a CSP
//   script-src 'self' valer sem 'unsafe-inline';
// - nada que a CSP style-src 'self' bloquearia (<style>, style=) e nenhum
//   frame, plugin, srcdoc ou meta refresh;
// - a 404.html só com caminhos a partir da raiz, para funcionar em /a/b/c.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const PAGES = ['index.html', 'privacidade.html', '404.html'];

// Comentário HTML termina no primeiro "-->": um "<!--" dentro dele não estende o
// comentário nem apaga o código que vem depois (há controle para isso).
const withoutComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '');

// Tag de abertura inteira, respeitando aspas (um ">" dentro de valor não fecha a tag).
const TAG = /<[a-z][^\s>/]*(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
// Atributo com valor entre aspas duplas, simples ou sem aspas.
const ATTR = /[\s"'/]([a-z][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi;

const NAMED = {
  colon: ':', tab: '\t', newline: '\n', lpar: '(', rpar: ')', amp: '&', quot: '"',
  apos: "'", lt: '<', gt: '>', sol: '/', period: '.', semi: ';',
};

// Decodifica entidades numéricas (&#106; &#x6a;) e as nomeadas usuais (&colon; &Tab;…).
const decodeEntities = (value) =>
  value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);?/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (match, name) => NAMED[name.toLowerCase()] ?? match);

// O navegador ignora espaços e caracteres de controle no esquema ("java\tscript:").
const isJavascriptUrl = (value) => /^javascript:/i.test(decodeEntities(value).replace(/[\u0000- ]/g, ''));

const URL_ATTRS = new Set(['href', 'src', 'action', 'formaction', 'xlink:href', 'data', 'poster']);
const FORBIDDEN_TAGS = ['style', 'iframe', 'object', 'embed', 'frame', 'frameset'];

// Lista os problemas de um HTML (vazia = ok).
function inlineCodeIssues(html) {
  const source = withoutComments(html);
  const issues = [];

  const scripts = [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
  for (const [, attrs, body] of scripts) {
    const type = /\stype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1]?.toLowerCase();
    if (/\ssrc\s*=/i.test(attrs)) {
      if (body.trim() !== '') issues.push(`<script src> com conteúdo inline: <script${attrs}>`);
    } else if (type !== 'application/ld+json') {
      issues.push(`<script> inline (type=${type ?? 'ausente'}): <script${attrs}>`);
    }
  }
  const opened = source.match(/<script\b/gi)?.length ?? 0;
  if (opened !== scripts.length) issues.push(`<script> sem fechamento (${opened} aberturas, ${scripts.length} completos)`);

  for (const name of FORBIDDEN_TAGS) {
    if (new RegExp(`<${name}\\b`, 'i').test(source)) issues.push(`elemento proibido: <${name}>`);
  }

  for (const [tag] of source.matchAll(TAG)) {
    const short = tag.slice(0, 80);
    if (/[\s"'/]on[a-z]+\s*=/i.test(tag)) issues.push(`atributo de evento: ${short}`);
    for (const [, rawName, double, single, bare] of tag.matchAll(ATTR)) {
      const name = rawName.toLowerCase();
      const value = double ?? single ?? bare ?? '';
      if (name === 'style') issues.push(`atributo style=: ${short}`);
      if (name === 'srcdoc') issues.push(`atributo srcdoc: ${short}`);
      if (name === 'http-equiv' && decodeEntities(value).trim().toLowerCase() === 'refresh') issues.push(`meta refresh: ${short}`);
      if (URL_ATTRS.has(name) && isJavascriptUrl(value)) issues.push(`URL javascript: em ${name}: ${short}`);
    }
  }
  for (const [match] of source.matchAll(/javascript\s*:/gi)) issues.push(`texto ${match}`);
  return issues;
}

for (const page of PAGES) {
  test(`${page}: sem script inline executável, on*, javascript:, style, srcdoc, refresh, frame ou plugin`, () => {
    assert.deepEqual(inlineCodeIssues(read(page)), []);
  });
}

test('controle: o verificador pega cada forma proibida', () => {
  const bad = [
    '<script>alert(1)</script>',
    '<script type="module">import "x";</script>',
    '<script type="text/javascript">x()</script>',
    '<SCRIPT>x()</SCRIPT>',
    '<script src="/a.js">x()</script>',
    '<script>alert(1)',
    '<script src="/a.js"></script><script>x()',
    '<img src="a.png" onerror="x()">',
    '<body ONLOAD="x()">',
    '<a href="#" onclick = "x()">a</a>',
    '<svg><circle/onload="x()"/></svg>',
    '<a title="a > b" onclick="x()">a</a>',
    "<a title='>' onmouseover='x()'>a</a>",
    '<a href="javascript:void(0)">a</a>',
    '<a href="JavaScript :x()">a</a>',
    '<a href="&#106;avascript&colon;x()">a</a>',
    '<a href="&#x6A;&#x61;vascript&#58;x()">a</a>',
    '<a href="java&Tab;script&colon;x()">a</a>',
    '<form action="&#106;avascript&#x3a;x()"></form>',
    '<button formaction="java&NewLine;script&colon;x()">b</button>',
    '<a href=javascript&colon;x()>a</a>',
    '<style>p{}</style>',
    '<STYLE media="all">p{}</STYLE>',
    '<p style="display:none">a</p>',
    "<p STYLE = 'x'>a</p>",
    '<div srcdoc="x"></div>',
    '<meta http-equiv="refresh" content="0;url=/x">',
    "<meta http-equiv='Refresh' content='0'>",
    '<meta http-equiv=refresh content=0>',
    '<iframe src="/x"></iframe>',
    '<object data="/x"></object>',
    '<embed src="/x">',
    '<!-- <!-- --> <script>x()</script>',
    '<!-- a --><a onclick="x()">a</a><!-- b -->',
  ];
  for (const html of bad) assert.notDeepEqual(inlineCodeIssues(html), [], html);
});

test('controle: o verificador aceita o que a regra permite', () => {
  const good = [
    '<script src="/assets/js/theme-init.js"></script>',
    '<script type="module" src="assets/js/nav.js"></script>',
    '<script type="application/ld+json">{"@type":"Place","url":"https://schema.org"}</script>',
    '<!-- <a onclick="x()">comentário</a> javascript: <style> <iframe> -->',
    '<p>Ponto de encontro: online, onde e quando quiser.</p>',
    '<a class="online" data-one="1" data-style="x" href="/index.html">a</a>',
    '<a href="https://wa.me/5547997224651?text=Ol%C3%A1" target="_blank" rel="noopener noreferrer">a</a>',
    '<a href="https://www.google.com/maps/search/?api=1&amp;query=a">a</a>',
    '<meta http-equiv="X-UA-Compatible" content="IE=edge">',
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path stroke-width="1.25" d="M1 8h14"/></svg>',
    '<link rel="stylesheet" href="/assets/css/base.css">',
  ];
  for (const html of good) assert.deepEqual(inlineCodeIssues(html), [], html);
});

test('controle: entidades decodificadas antes de procurar javascript:', () => {
  assert.equal(decodeEntities('&#106;&#x61;&#X76;a&colon;&Tab;&amp;&unknown;'), 'java:\t&&unknown;');
  assert.equal(isJavascriptUrl('&#106;ava&NewLine;script&colon;x()'), true);
  assert.equal(isJavascriptUrl('https://wa.me/5547997224651'), false);
});

// ---------- 404 em endereços aninhados ----------
test('404.html: todo caminho local é a partir da raiz ("/…") ou âncora ("#…")', () => {
  const html = withoutComments(read('404.html'));
  const refs = [
    ...[...html.matchAll(/\s(?:href|src)\s*=\s*(["'])(.*?)\1/gi)].map((m) => m[2]),
    ...[...html.matchAll(/\ssrcset\s*=\s*(["'])(.*?)\1/gi)].flatMap((m) => m[2].split(',').map((item) => item.trim().split(/\s+/)[0])),
  ];
  const local = refs.filter((url) => !/^[a-z][a-z0-9+.-]*:/i.test(url));
  assert.ok(local.length > 20, `caminhos locais: ${local.length}`);
  assert.deepEqual(local.filter((url) => !/^(?:\/(?!\/)|#)/.test(url)), []);
});

test('404.html: sem <base>; os caminhos a partir da raiz dispensam a base', () => {
  assert.doesNotMatch(read('404.html'), /<base\b/i);
});
