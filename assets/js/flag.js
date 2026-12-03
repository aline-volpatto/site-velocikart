// Bandeira quadriculada ondulando no hero (VK-008).
// Fórmula da proposta v3 (DESIGN_SYSTEM.md §7b): quadrados de 30px deslocados por
// uma onda senoidal, com dobras de luz e esmaecendo em direção ao texto.
//
// A cor vem só dos tokens --flag-rgb e --flag-alpha (variables.css), lidos com
// getComputedStyle; nenhum valor de cor fica escrito aqui.
//
// O canvas expõe o estado em data-flag-state: running | paused | static.

export const CELL = 30;
// Fração da largura do canvas em que a bandeira vai de invisível (borda do texto)
// a opacidade total.
export const FADE_REACH = 0.6;

const WAVE_X = 0.018;
const WAVE_Y = 0.004;
const WAVE_SPEED = 0.0022;
const AMPLITUDE_X = 4;
const AMPLITUDE_Y = 9;

/** Fase da onda no ponto (x, y) no instante t (ms). */
export function wavePhase(x, y, t) {
  return x * WAVE_X - t * WAVE_SPEED + y * WAVE_Y;
}

/** Ponto (x, y) deslocado pela onda; a amplitude vertical cresce para a direita. */
export function displacePoint(x, y, t, width) {
  const wave = Math.sin(wavePhase(x, y, t));
  const growth = width > 0 ? 0.4 + x / width : 0.4;
  return [x + wave * AMPLITUDE_X, y + wave * AMPLITUDE_Y * growth];
}

/** Brilho da dobra (0,3 a 1) na coluna x: multiplica a opacidade do quadrado. */
export function foldShade(x, t) {
  return 0.65 + 0.35 * Math.cos(x * WAVE_X - t * WAVE_SPEED);
}

/** Esmaecimento: 0 na borda voltada ao texto (x = 0), 1 a partir de FADE_REACH. */
export function fadeAlpha(x, width) {
  if (!(width > 0)) return 0;
  return Math.min(1, Math.max(0, x / (width * FADE_REACH)));
}

/** Lê "255, 255, 255" (ou "0 0 0") como [r, g, b]; devolve null se inválido. */
export function parseRgbTriplet(value) {
  const parts = String(value ?? '').trim().split(/[\s,]+/).filter(Boolean);
  if (parts.length !== 3) return null;
  const numbers = parts.map(Number);
  if (!numbers.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) return null;
  return numbers;
}

/** [r, g, b] e opacidade (0 a 1) no formato #rrggbbaa aceito pelo canvas. */
export function toCanvasColor([r, g, b], alpha = 1) {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
  return `#${[r, g, b, a].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
}

/** Opacidade base do token --flag-alpha (0 a 1); 0 se inválida (valor inteiro tem de ser numérico). */
export function parseAlpha(value) {
  const text = String(value ?? '').trim();
  const alpha = text === '' ? Number.NaN : Number(text);
  return Number.isFinite(alpha) ? Math.min(1, Math.max(0, alpha)) : 0;
}

/** Densidade máxima do buffer: acima de 2× não há ganho visível e o custo de memória/GPU cresce. */
export const MAX_DPR = 2;

/** Tamanho do buffer do canvas em pixels do dispositivo (DPR limitado a MAX_DPR). */
export function backingSize(cssWidth, cssHeight, dpr) {
  const ratio = Math.min(dpr > 0 ? dpr : 1, MAX_DPR);
  return { width: Math.round(cssWidth * ratio), height: Math.round(cssHeight * ratio) };
}

/** Estado da animação: reduced-motion vence; fora da tela ou aba oculta pausa. */
export function flagState({ reducedMotion, visible, pageHidden }) {
  if (reducedMotion) return 'static';
  return visible && !pageHidden ? 'running' : 'paused';
}

/** Liga a bandeira a um <canvas>. Devolve uma função que desliga tudo. */
export function initFlag(canvas, win = window) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const doc = win.document;
  const reducedMotion = win.matchMedia('(prefers-reduced-motion: reduce)');
  const colorScheme = win.matchMedia('(prefers-color-scheme: dark)');

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rgb = null;
  let alpha = 0;
  let fill = null;
  let visible = true;
  let state = '';
  let frame = 0;

  function readColor() {
    const style = win.getComputedStyle(canvas);
    rgb = parseRgbTriplet(style.getPropertyValue('--flag-rgb'));
    alpha = parseAlpha(style.getPropertyValue('--flag-alpha'));
    fill = null;
  }

  function resize() {
    dpr = win.devicePixelRatio || 1;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const size = backingSize(width, height, dpr);
    if (canvas.width !== size.width) canvas.width = size.width;
    if (canvas.height !== size.height) canvas.height = size.height;
    fill = null;
  }

  // Gradiente da cor da bandeira: transparente na borda do texto, opaco a partir
  // de FADE_REACH (mesma reta de fadeAlpha). A opacidade de cada quadrado entra
  // por globalAlpha.
  function fillStyle() {
    if (!fill) {
      fill = ctx.createLinearGradient(0, 0, width * FADE_REACH, 0);
      fill.addColorStop(0, toCanvasColor(rgb, fadeAlpha(0, width)));
      fill.addColorStop(1, toCanvasColor(rgb, fadeAlpha(width * FADE_REACH, width)));
    }
    return fill;
  }

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!rgb || alpha === 0 || width === 0 || height === 0) return;
    ctx.fillStyle = fillStyle();
    const cols = Math.ceil(width / CELL) + 2;
    const rows = Math.ceil(height / CELL) + 2;
    const point = (i, j) => displacePoint(i * CELL - CELL, j * CELL - CELL, t, width);
    for (let i = 0; i < cols; i += 1) {
      ctx.globalAlpha = alpha * foldShade(i * CELL, t);
      for (let j = (i % 2); j < rows; j += 2) {
        const [x1, y1] = point(i, j);
        const [x2, y2] = point(i + 1, j);
        const [x3, y3] = point(i + 1, j + 1);
        const [x4, y4] = point(i, j + 1);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.lineTo(x4, y4);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function loop(t) {
    // Rede de segurança: nem todo ambiente avisa a troca de DPR por evento.
    if ((win.devicePixelRatio || 1) !== dpr) resize();
    draw(t);
    frame = win.requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (frame) win.cancelAnimationFrame(frame);
    frame = 0;
  }

  function update() {
    const next = flagState({ reducedMotion: reducedMotion.matches, visible, pageHidden: doc.hidden });
    if (next === state) return;
    state = next;
    canvas.dataset.flagState = next;
    if (next === 'running') {
      if (!frame) frame = win.requestAnimationFrame(loop);
    } else {
      stopLoop();
      if (next === 'static') draw(0);
    }
  }

  // Em movimento, o próximo quadro já redesenha; parado, redesenha agora.
  // Pausado (fora da tela ou aba oculta), não desenha: ao voltar, o loop repinta.
  function redrawIfStill() {
    if (state === 'static') draw(0);
  }

  const onResize = () => {
    resize();
    redrawIfStill();
  };
  const onColorChange = () => {
    readColor();
    redrawIfStill();
  };

  // Mudança de DPR (zoom, troca de monitor) sem mudança do tamanho em CSS.
  let dprQuery = null;
  const watchDpr = () => {
    dprQuery?.removeEventListener('change', onDprChange);
    dprQuery = win.matchMedia(`(resolution: ${win.devicePixelRatio || 1}dppx)`);
    dprQuery.addEventListener('change', onDprChange);
  };
  function onDprChange() {
    watchDpr();
    onResize();
  }

  const resizeObserver = new win.ResizeObserver(onResize);
  const intersection = new win.IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    update();
  });
  const themeObserver = new win.MutationObserver(onColorChange);

  readColor();
  resize();
  watchDpr();
  update();

  resizeObserver.observe(canvas);
  intersection.observe(canvas);
  themeObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  colorScheme.addEventListener('change', onColorChange);
  reducedMotion.addEventListener('change', update);
  doc.addEventListener('visibilitychange', update);

  return () => {
    stopLoop();
    resizeObserver.disconnect();
    intersection.disconnect();
    themeObserver.disconnect();
    colorScheme.removeEventListener('change', onColorChange);
    reducedMotion.removeEventListener('change', update);
    doc.removeEventListener('visibilitychange', update);
    dprQuery?.removeEventListener('change', onDprChange);
  };
}

if (typeof document !== 'undefined') {
  const canvas = document.querySelector('.hero__flag');
  if (canvas) initFlag(canvas);
}
