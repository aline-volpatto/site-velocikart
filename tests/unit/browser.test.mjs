import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { launchBrowser } from '../e2e/browser.mjs';

const profiles = () => readdirSync(tmpdir()).filter((name) => name.startsWith('vk-chrome-')).length;

test('com o Chrome ausente, falha com mensagem clara e sem deixar perfil temporário', async () => {
  const before = profiles();
  await assert.rejects(launchBrowser({ chromePath: '/caminho/que/nao/existe/chrome' }), /Defina CHROME_PATH/);
  assert.equal(profiles(), before);
});
