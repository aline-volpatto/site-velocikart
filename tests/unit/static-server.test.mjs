import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { resolveSafePath } from '../e2e/static-server.mjs';

const root = resolve('/site');

test('resolve arquivos e diretórios dentro da raiz', () => {
  assert.equal(resolveSafePath(root, '/'), join(root, 'index.html'));
  assert.equal(resolveSafePath(root, '/assets/css/base.css?v=1'), join(root, 'assets/css/base.css'));
  assert.equal(resolveSafePath(root, '/privacidade/'), join(root, 'privacidade/index.html'));
  assert.equal(resolveSafePath(root, '/a%20b.png'), join(root, 'a b.png'));
});

test('recusa arquivos ocultos, travessia de diretório e caminhos inválidos', () => {
  for (const path of [
    '/.git/HEAD',
    '/.claude/settings.json',
    '/assets/.env',
    '/%2egit/config',
    '/../segredo',
    '/assets/../../segredo',
    '/%2e%2e/segredo',
    '/a\\..\\b',
    '/arquivo%00.html',
    '/%E0%A4%A',
    'sem-barra',
  ]) {
    assert.equal(resolveSafePath(root, path), null, path);
  }
});
