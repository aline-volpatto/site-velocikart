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
// Variável opcional: CHROME_PATH (caminho do executável do Chrome). O valor
// precisa ser confiável: o binário indicado é executado.

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { DEFAULT_CHROME, QUIET_FLAGS, chromeEnv } from '../../scripts/chrome-flags.mjs';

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
      const raw = this.#buffer.slice(0, end);
      this.#buffer = this.#buffer.slice(end + 1);
      let message;
      try {
        message = JSON.parse(raw);
      } catch {
        this.failAll(new Error('Mensagem inválida recebida do Chrome.'));
        continue;
      }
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
    ).finally(() => this.#pending.delete(id));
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

  // Assina eventos `method` da sessão indicada; devolve a função que cancela.
  on(method, sessionId, listener) {
    const wrapped = (message) => {
      if (message.method === method && message.sessionId === sessionId) listener(message.params);
    };
    this.#listeners.add(wrapped);
    return () => this.#listeners.delete(wrapped);
  }

  failAll(error) {
    for (const { reject } of this.#pending.values()) reject(error);
    this.#pending.clear();
  }
}

// Falha com mensagem clara quando o documento respondeu 4xx/5xx.
// Status null/0 (about:blank, data:, navegador sem responseStatus) passa.
export function assertHttpOk(url, status) {
  if (typeof status === 'number' && status >= 400) {
    throw new Error(`Falha ao abrir ${url}: HTTP ${status}`);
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

  // Devolve o status HTTP do documento. `allowHttpError: true` aceita 4xx/5xx
  // (ex.: abrir de propósito a página 404 servida para um caminho inexistente).
  async goto(url, { allowHttpError = false } = {}) {
    const loaded = this.connection.waitFor('Page.loadEventFired', this.sessionId);
    const { errorText } = await this.send('Page.navigate', { url });
    if (errorText) {
      loaded.catch(() => {});
      throw new Error(`Falha ao abrir ${url}: ${errorText}`);
    }
    await loaded;
    // Status HTTP do documento (Navigation Timing). 4xx/5xx falham o goto,
    // para um teste não passar em cima de uma página de erro.
    const status = await this.evaluate('performance.getEntriesByType("navigation")[0]?.responseStatus ?? null');
    if (!allowHttpError) assertHttpOk(url, status);
    return status;
  }

  // Roda `source` em todo documento novo desta página, antes de qualquer script
  // da página. Devolve o identificador para removeInitScript.
  async addInitScript(source) {
    const { identifier } = await this.send('Page.addScriptToEvaluateOnNewDocument', { source });
    return identifier;
  }

  removeInitScript(identifier) {
    return this.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  }

  // Assina um evento do CDP desta página (ex.: 'Runtime.exceptionThrown').
  // Devolve a função que cancela a assinatura.
  on(method, listener) {
    return this.connection.on(method, this.sessionId, listener);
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

  // Desfaz qualquer emulação de mídia, para um teste não afetar o seguinte.
  resetMedia() {
    return this.send('Emulation.setEmulatedMedia', { features: [] });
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
  const cleanup = () => rmSync(profile, { recursive: true, force: true });
  const chrome = spawn(
    chromePath,
    [
      '--headless',
      '--remote-debugging-pipe',
      `--user-data-dir=${profile}`,
      ...QUIET_FLAGS,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'], env: chromeEnv() },
  );

  // Espera o processo de fato iniciar: com o Chrome ausente, falha aqui com
  // uma mensagem clara, sem escrever no pipe de um processo que não existe.
  try {
    await new Promise((resolve, reject) => {
      chrome.once('spawn', resolve);
      chrome.once('error', reject);
    });
  } catch (error) {
    cleanup();
    throw new Error(`Chrome não encontrado ou não executável em "${chromePath}". Defina CHROME_PATH. (${error.code ?? error.message})`);
  }

  let stderr = '';
  chrome.stderr.on('data', (chunk) => {
    stderr = (stderr + chunk).slice(-4000);
  });
  const exited = new Promise((resolve) => chrome.once('exit', resolve));
  const connection = new Connection(chrome.stdio[3], chrome.stdio[4]);
  const fail = (error) => connection.failAll(error);
  chrome.once('exit', (code) => {
    const detail = stderr.split('\n').filter((l) => l && !l.includes('crashpad')).join('\n');
    fail(new Error(`O Chrome encerrou (código ${code}).\n${detail}`));
  });
  chrome.on('error', fail);
  chrome.stdio[3].on('error', fail);
  chrome.stdio[4].on('error', fail);

  // Encerra o Chrome sem travar: tenta o fim normal, depois SIGKILL.
  const stop = async () => {
    try {
      await withTimeout(exited, 'encerrar o Chrome', 5_000);
    } catch {
      chrome.kill('SIGKILL');
      await withTimeout(exited, 'encerrar o Chrome (SIGKILL)', 5_000).catch(() => {});
    }
  };

  try {
    await connection.send('Browser.getVersion');
  } catch (error) {
    chrome.kill();
    await stop();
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
      } catch {
        chrome.kill();
      }
      await stop();
      cleanup();
    },
  };
}
