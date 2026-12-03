// Headers HTTP da Netlify (VK-017): sintaxe do _headers e presença de cada
// header obrigatório, com os valores decididos. O e2e tests/e2e/csp.test.mjs
// prova no Chrome que esta CSP não bloqueia nada do site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSiteHeaders, parseNetlifyHeaders } from '../e2e/netlify-headers.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const text = readFileSync(join(root, '_headers'), 'utf8');

// "a b; c d" → { a: ['b'], c: ['d'] }
const parseCsp = (value) =>
  Object.fromEntries(
    value.split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
      const [name, ...sources] = d.split(/\s+/);
      return [name.toLowerCase(), sources];
    }),
  );

test('_headers: sintaxe válida da Netlify, um único bloco /*', () => {
  const blocks = parseNetlifyHeaders(text);
  assert.deepEqual(blocks.map((b) => b.path), ['/*']);
  // Cada linha que não é comentário nem vazia é o caminho ou "  Nome: valor".
  for (const line of text.split('\n')) {
    if (line.trim() === '' || line.startsWith('#')) continue;
    assert.match(line, /^(?:\/\*|  [A-Za-z-]+: \S.*)$/, line);
  }
});

test('_headers: exatamente os seis headers de segurança, sem Cache-Control', () => {
  assert.deepEqual(Object.keys(loadSiteHeaders(root)).sort(), [
    'Content-Security-Policy',
    'Cross-Origin-Opener-Policy',
    'Permissions-Policy',
    'Referrer-Policy',
    'Strict-Transport-Security',
    'X-Content-Type-Options',
  ]);
});

test('CSP: tudo fechado por padrão, só o próprio domínio, sem inline nem eval, com Trusted Types', () => {
  const csp = parseCsp(loadSiteHeaders(root)['Content-Security-Policy']);
  assert.deepEqual(csp, {
    'default-src': ["'none'"],
    'script-src': ["'self'"],
    'style-src': ["'self'"],
    'img-src': ["'self'"],
    'font-src': ["'self'"],
    'manifest-src': ["'self'"],
    'form-action': ["'none'"],
    'frame-ancestors': ["'none'"],
    'base-uri': ["'none'"],
    'object-src': ["'none'"],
    'worker-src': ["'none'"],
    'require-trusted-types-for': ["'script'"],
    'trusted-types': ["'none'"],
  });
  const all = Object.values(csp).flat().join(' ');
  assert.doesNotMatch(all, /unsafe-|https?:|\*|data:|blob:|nonce-|sha\d+-/);
});

test('nosniff, Referrer-Policy, COOP e Permissions-Policy', () => {
  const h = loadSiteHeaders(root);
  assert.equal(h['X-Content-Type-Options'], 'nosniff');
  assert.equal(h['Referrer-Policy'], 'no-referrer');
  assert.equal(h['Cross-Origin-Opener-Policy'], 'same-origin');
  const features = h['Permissions-Policy'].split(',').map((f) => f.trim());
  for (const feature of ['camera', 'microphone', 'geolocation', 'payment', 'usb', 'browsing-topics']) {
    assert.ok(features.includes(`${feature}=()`), `${feature} desligado`);
  }
  assert.ok(features.every((f) => /^[a-z-]+=\(\)$/.test(f)), 'todo recurso listado fica desligado');
});

test('HSTS: um ano, sem includeSubDomains e sem preload (domínio ainda não definido)', () => {
  assert.equal(loadSiteHeaders(root)['Strict-Transport-Security'], 'max-age=31536000');
});

test('controle: o leitor recusa _headers malformado', () => {
  assert.throws(() => parseNetlifyHeaders('  X-A: b\n'), /fora de um bloco/);
  assert.throws(() => parseNetlifyHeaders('/*\n  X-A b\n'), /Nome: valor/);
  assert.throws(() => parseNetlifyHeaders('/*\n  X A: b\n'), /nome de header inválido/);
  assert.throws(() => parseNetlifyHeaders('/*\n  X-A:\n'), /sem valor/);
  assert.throws(() => parseNetlifyHeaders('/*\n  X-A: b\n  x-a: c\n'), /repetido/);
  assert.throws(() => parseNetlifyHeaders('*\n  X-A: b\n'), /caminho inválido/);
  assert.deepEqual(parseNetlifyHeaders('# c\n\n/*\n  X-A: b: c\n'), [{ path: '/*', headers: { 'X-A': 'b: c' } }]);
});
