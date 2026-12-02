import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { isInsideRoot, resolveSafePath } from '../e2e/static-server.mjs';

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

test('recusa link simbólico que aponta para fora da raiz', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const base = mkdtempSync(join(tmpdir(), 'vk-root-'));
  try {
    const site = join(base, 'site');
    mkdirSync(site);
    writeFileSync(join(site, 'ok.txt'), 'ok');
    writeFileSync(join(base, 'fora.txt'), 'segredo');
    symlinkSync(join(base, 'fora.txt'), join(site, 'atalho.txt'));
    assert.equal(await isInsideRoot(site, join(site, 'ok.txt')), true);
    assert.equal(await isInsideRoot(site, join(site, 'atalho.txt')), false);
    assert.equal(await isInsideRoot(site, join(site, 'nao-existe.txt')), false);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
