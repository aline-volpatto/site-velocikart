// Controle do Chrome headless pelo Chrome DevTools Protocol, sem dependências.
// A conexão usa --remote-debugging-pipe (descritores 3 e 4): nenhuma porta
// de depuração é aberta. Cada mensagem é um JSON terminado por '\0'.
//
// Uso:
//   const browser = await launchBrowser();
//   const page = await browser.newPage();
//   await page.goto('http://127.0.0.1:1234/');
//   const title = await page.evaluate('document.title');
//   await browser.close();
//
// Variável opcional: CHROME_PATH (caminho do executável do Chrome).

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DEFAULT_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TIMEOUT_MS = 15_000;

const withTimeout = (promise, label, ms = TIMEOUT_MS) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`Tempo esgotado: ${label}`)), ms).unref()),
  ]);

class Connection {
  #nextId = 1;
  #pending = new Map();
  #listeners = new Set();
  #buffer = '';

  constructor(input, output) {
    this.input = input;
    output.setEncoding('utf8');
    output.on('data', (chunk) => this.#receive(chunk));
  }

  #receive(chunk) {
    this.#buffer += chunk;
    let end;
    while ((end = this.#buffer.indexOf('\0')) !== -1) {
      const message = JSON.parse(this.#buffer.slice(0, end));
      this.#buffer = this.#buffer.slice(end + 1);
      if (message.id && this.#pending.has(message.id)) {
        const { resolve, reject, method } = this.#pending.get(message.id);
        this.#pending.delete(message.id);
        if (message.error) reject(new Error(`${method}: ${message.error.message}`));
        else resolve(message.result);
      } else if (message.method) {
        for (const listener of this.#listeners) listener(message);
      }
    }
  }

  send(method, params = {}, sessionId) {
    const id = this.#nextId++;
    const message = { id, method, params, ...(sessionId && { sessionId }) };
    return withTimeout(
      new Promise((resolve, reject) => {
        this.#pending.set(id, { resolve, reject, method });
        this.input.write(JSON.stringify(message) + '\0');
      }),
      method,
    );
  }

  // Espera o primeiro evento `method` (da sessão indicada) que satisfaça `predicate`.
  waitFor(method, sessionId, predicate = () => true) {
    let listener;
    return withTimeout(
      new Promise((resolve) => {
        listener = (message) => {
          if (message.method === method && message.sessionId === sessionId && predicate(message.params)) {
            resolve(message.params);
          }
        };
        this.#listeners.add(listener);
      }),
      method,
    ).finally(() => this.#listeners.delete(listener));
  }

  failAll(error) {
    for (const { reject } of this.#pending.values()) reject(error);
    this.#pending.clear();
  }
}

class Page {
  constructor(connection, sessionId) {
    this.connection = connection;
    this.sessionId = sessionId;
  }

  send(method, params) {
    return this.connection.send(method, params, this.sessionId);
  }

  async goto(url) {
    const loaded = this.connection.waitFor('Page.loadEventFired', this.sessionId);
    const { errorText } = await this.send('Page.navigate', { url });
    if (errorText) {
      loaded.catch(() => {});
      throw new Error(`Falha ao abrir ${url}: ${errorText}`);
    }
    await loaded;
  }

  async evaluate(expression) {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (exceptionDetails) {
      throw new Error(`Erro na página: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
    }
    return result.value;
  }

  // Ex.: emulateMedia({ 'prefers-color-scheme': 'dark', 'prefers-reduced-motion': 'reduce' })
  emulateMedia(features) {
    return this.send('Emulation.setEmulatedMedia', {
      features: Object.entries(features).map(([name, value]) => ({ name, value })),
    });
  }

  setViewport(width, height, deviceScaleFactor = 1) {
    return this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor,
      mobile: width < 768,
    });
  }

  async screenshot(file) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(file, Buffer.from(data, 'base64'));
  }
}

export async function launchBrowser({ chromePath = process.env.CHROME_PATH || DEFAULT_CHROME } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'vk-chrome-'));
  const chrome = spawn(
    chromePath,
    [
      '--headless',
      '--remote-debugging-pipe',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-extensions',
      '--disable-sync',
      // Sem tráfego de rede próprio do Chrome durante os testes.
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-default-apps',
      '--metrics-recording-only',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] },
  );

  let stderr = '';
  chrome.stderr.on('data', (chunk) => {
    stderr = (stderr + chunk).slice(-4000);
  });
  const exited = new Promise((resolve) => chrome.once('exit', resolve));
  const connection = new Connection(chrome.stdio[3], chrome.stdio[4]);
  chrome.once('exit', (code) => {
    const detail = stderr.split('\n').filter((l) => l && !l.includes('crashpad')).join('\n');
    connection.failAll(new Error(`O Chrome encerrou (código ${code}).\n${detail}`));
  });
  chrome.once('error', (error) => connection.failAll(error));

  const cleanup = () => rmSync(profile, { recursive: true, force: true });

  try {
    await connection.send('Browser.getVersion');
  } catch (error) {
    chrome.kill();
    await exited;
    cleanup();
    throw error;
  }

  return {
    async newPage() {
      const { targetId } = await connection.send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await connection.send('Target.attachToTarget', { targetId, flatten: true });
      const page = new Page(connection, sessionId);
      await page.send('Page.enable');
      await page.send('Runtime.enable');
      return page;
    },
    async close() {
      try {
        await connection.send('Browser.close');
        await withTimeout(exited, 'encerrar o Chrome', 5_000);
      } catch {
        chrome.kill('SIGKILL');
        await exited;
      } finally {
        cleanup();
      }
    },
  };
}
