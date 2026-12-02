// Opções comuns do Chrome headless usadas pelos testes e2e e pelo gerador
// de diagramas: sem tráfego de rede próprio do Chrome e sem extensões.
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const DEFAULT_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export const QUIET_FLAGS = [
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-gpu',
  '--disable-extensions',
  '--disable-sync',
  '--disable-background-networking',
  '--disable-component-update',
  '--disable-default-apps',
  '--disable-client-side-phishing-detection',
  '--no-pings',
  '--metrics-recording-only',
];

// CHROME_PATH precisa ser confiável: o binário indicado é executado.
export const chromePath = () => process.env.CHROME_PATH || DEFAULT_CHROME;

// No macOS o Chrome ignora TMPDIR e cria o socket de instância única
// (SingletonSocket) na pasta temporária do sistema (/var/folders/…/T).
// MAC_CHROMIUM_TMPDIR mantém esse socket numa pasta fixa e curta (sockets
// Unix têm limite de ~104 caracteres), junto dos demais temporários do
// projeto. No Claude Code, `npm run e2e` e `npm run diagram` rodam fora do
// sandbox (docs/SECURITY_MODEL.md §3), porque o Chrome não inicia nele.
export function chromeTempDir() {
  return process.env.VK_CHROME_TMPDIR || join(tmpdir(), 'vk-chrome');
}

export function chromeEnv() {
  const dir = chromeTempDir();
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return { ...process.env, MAC_CHROMIUM_TMPDIR: dir };
}
