// Tema Dark/Light (VK-005): seletor lua/sol, escolha persistida e
// acompanhamento do sistema enquanto não houver escolha manual.
// O tema inicial já foi aplicado por theme-init.js (síncrono, no <head>).
// Importar este módulo no Node não toca o DOM: a inicialização só roda
// quando `document` existe.

export const STORAGE_KEY = 'velocikart-theme';
export const THEMES = Object.freeze(['dark', 'light']);

const isTheme = (value) => THEMES.includes(value);

/**
 * Regra única do tema: a escolha salva vale se for válida; senão, o sistema.
 * Mesma tabela de casos de theme-init.js.
 * @param {{ stored?: unknown, systemPrefersDark?: boolean }} input
 * @returns {'dark' | 'light'}
 */
export function resolveTheme({ stored, systemPrefersDark } = {}) {
  if (isTheme(stored)) return stored;
  return systemPrefersDark ? 'dark' : 'light';
}

function readStored() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

function writeStored(theme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Armazenamento bloqueado: a escolha vale só nesta página.
  }
}

// Duração da transição, lida do token --duration-theme (200ms).
function transitionMs(root) {
  const raw = getComputedStyle(root).getPropertyValue('--duration-theme').trim();
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) return 200;
  return raw.endsWith('ms') ? value : value * 1000;
}

function init() {
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const buttons = [...document.querySelectorAll('[data-theme-value]')];
  let manual = readStored();
  let transitionTimer;

  // A classe theme-transition liga a transição de cor só durante a troca
  // (theme-toggle.css); a regra global de reduced-motion a anula.
  function apply(theme, { animate = false } = {}) {
    if (animate && root.dataset.theme !== theme) {
      root.classList.add('theme-transition');
      clearTimeout(transitionTimer);
      transitionTimer = setTimeout(() => root.classList.remove('theme-transition'), transitionMs(root) + 50);
    }
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.themeValue === theme));
    }
  }

  const current = () => resolveTheme({ stored: manual, systemPrefersDark: system.matches });

  apply(current());

  // Sem JS o seletor fica oculto (atributo hidden no HTML); aqui ele aparece.
  // Vem antes das assinaturas: se uma delas falhar num navegador antigo, o
  // seletor continua visível e funcional.
  for (const group of document.querySelectorAll('[data-theme-toggle]')) group.hidden = false;

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const theme = button.dataset.themeValue;
      if (!isTheme(theme)) return;
      manual = theme;
      writeStored(theme);
      apply(theme, { animate: true });
    });
  }

  // Sem escolha manual, acompanha a mudança do sistema ao vivo.
  const onSystemChange = () => {
    if (!manual) apply(current(), { animate: true });
  };
  // Safari < 14 só tem addListener.
  if (typeof system.addEventListener === 'function') system.addEventListener('change', onSystemChange);
  else system.addListener?.(onSystemChange);

  // Mantém outras abas da mesma origem em sincronia com a escolha salva.
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    manual = readStored();
    apply(current(), { animate: true });
  });

}

if (typeof document !== 'undefined') init();
