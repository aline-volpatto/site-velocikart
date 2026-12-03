import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { assertHttpOk, launchBrowser } from '../e2e/browser.mjs';

const profiles = () => readdirSync(tmpdir()).filter((name) => name.startsWith('vk-chrome-')).length;

test('com o Chrome ausente, falha com mensagem clara e sem deixar perfil temporário', async () => {
  const before = profiles();
  await assert.rejects(launchBrowser({ chromePath: '/caminho/que/nao/existe/chrome' }), /Defina CHROME_PATH/);
  assert.equal(profiles(), before);
});

// goto usa assertHttpOk com o status do documento (VK-005, pendência da VK-002).
test('assertHttpOk: 4xx/5xx falham; 2xx, 3xx e status ausente passam', () => {
  for (const status of [400, 403, 404, 410, 500, 503]) {
    assert.throws(() => assertHttpOk('http://127.0.0.1/x', status), new RegExp(`HTTP ${status}`));
  }
  for (const status of [200, 204, 304, 0, null, undefined]) {
    assert.doesNotThrow(() => assertHttpOk('http://127.0.0.1/x', status));
  }
});
