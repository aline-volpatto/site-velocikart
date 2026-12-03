// Header (VK-006): menu mobile, seção ativa (aria-current) e item "Avaliações".
// Sem JS, todos os links ficam visíveis e o botão "Menu" continua oculto.
// Não usa innerHTML nem dados do usuário: só atributos e classes.

const DESKTOP = '(min-width: 1024px)';

// Índice da seção ativa. `rects` são as caixas ({ top, bottom }, de
// getBoundingClientRect) na ordem do documento e `line` é a linha de leitura.
// Vale a seção que contém a linha; se nenhuma contém, a última que já passou
// dela; antes da primeira seção, a primeira; no fim da página, a última.
export function pickActiveIndex(rects, line, atBottom = false) {
  if (rects.length === 0) return -1;
  if (atBottom) return rects.length - 1;
  const containing = rects.findIndex(({ top, bottom }) => top <= line && line < bottom);
  if (containing !== -1) return containing;
  let active = 0;
  rects.forEach(({ top }, i) => {
    if (top <= line) active = i;
  });
  return active;
}

export function initNav(root = document) {
  const nav = root.querySelector('.site-header__nav');
  const toggle = nav?.querySelector('.site-header__menu-toggle');
  const menu = nav && root.getElementById(toggle?.getAttribute('aria-controls') ?? '');
  if (!nav || !toggle || !menu) return;

  const view = root.defaultView;
  const header = nav.closest('.site-header');

  // "Avaliações" segue o estado da seção: oculta enquanto #avaliacoes estiver oculta.
  for (const link of menu.querySelectorAll('a[href^="#"]')) {
    const target = root.getElementById(link.hash.slice(1));
    const item = link.closest('li');
    if (item) item.hidden = !target || target.hidden;
  }

  // ---------- Menu mobile ----------
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('site-header__nav--open', open);
  };

  nav.classList.add('site-header__nav--enhanced');
  toggle.hidden = false;

  toggle.addEventListener('click', () => setOpen(!isOpen()));

  // No documento todo: com o menu aberto pelo mouse, o foco pode não estar no nav
  // (no Safari, o clique não foca o botão).
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      setOpen(false);
      toggle.focus();
    }
  });

  // Link do menu com o foco, guardado até o foco ir para outro lugar, um
  // destino ser escolhido ou haver um clique. Quando o link some (painel
  // fechado ao cruzar o breakpoint), o navegador pode tirar o foco dele antes
  // do evento "change" da media query; este registro cobre esse caso (VK-021).
  let menuFocus = null;
  root.addEventListener('focusin', (event) => {
    menuFocus = menu.contains(event.target) ? event.target : null;
  });
  root.addEventListener('pointerdown', () => {
    menuFocus = null;
  });

  // Fecha ao escolher um destino ou quando o foco sai do menu (Tab para fora).
  menu.addEventListener('click', (event) => {
    if (!event.target.closest('a')) return;
    menuFocus = null;
    setOpen(false);
  });
  nav.addEventListener('focusout', (event) => {
    if (isOpen() && event.relatedTarget && !nav.contains(event.relatedTarget)) setOpen(false);
  });
  root.addEventListener('click', (event) => {
    if (isOpen() && !nav.contains(event.target)) setOpen(false);
  });

  // ---------- Ordem do header (VK-014) ----------
  // A grade mostra marca │ links │ tema no desktop e marca │ tema │ Menu abaixo de
  // 1024px (layout.css). O HTML segue a ordem do desktop; abaixo de 1024px o
  // seletor de tema passa para antes do nav, para o Tab seguir a ordem visual.
  // O visual não muda: cada filho do header tem a sua área nomeada na grade.
  const desktop = view.matchMedia(DESKTOP);
  const theme = header && [...header.children].find((el) => el.matches('.site-header__theme'));
  const placeTheme = () => {
    if (!theme) return;
    const themeFirst = Boolean(nav.compareDocumentPosition(theme) & view.Node.DOCUMENT_POSITION_PRECEDING);
    if (themeFirst === !desktop.matches) return;
    const focused = theme.contains(root.activeElement) ? root.activeElement : null;
    if (desktop.matches) nav.after(theme);
    else nav.before(theme);
    focused?.focus({ preventScroll: true });
  };
  placeTheme();

  // Botão Menu com o foco, com o mesmo cuidado: no desktop ele some
  // (display: none) e o navegador pode tirar o foco dele antes do "change".
  let toggleFocus = false;
  root.addEventListener('focusin', (event) => {
    toggleFocus = event.target === toggle;
  });
  root.addEventListener('pointerdown', () => {
    toggleFocus = false;
  });

  // No desktop o menu sempre aparece; ao cruzar o breakpoint, volta ao estado fechado.
  // O foco não pode cair no <body> quando o elemento focado some (VK-021):
  // - abaixo de 1024px os links ficam no painel fechado: o foco vai para o botão Menu;
  // - a partir de 1024px o botão some: o foco vai para o primeiro link visível.
  desktop.addEventListener('change', () => {
    const active = root.activeElement;
    const lost = !active || active === root.body;
    const focusInMenu = menu.contains(active) || (lost && menuFocus !== null);
    const focusOnToggle = active === toggle || (lost && toggleFocus);
    setOpen(false);
    placeTheme();
    if (focusInMenu && !desktop.matches) {
      toggle.focus({ preventScroll: true });
    } else if (focusOnToggle && desktop.matches) {
      const first = [...menu.querySelectorAll('a')].find((link) => link.getClientRects().length > 0);
      first?.focus({ preventScroll: true });
    }
  });

  // ---------- Seção ativa ----------
  const links = [...menu.querySelectorAll('a[href^="#"]')];
  const markActive = () => {
    const visible = links
      .map((link) => ({ link, section: root.getElementById(link.hash.slice(1)) }))
      .filter(({ link, section }) => section && !section.hidden && !link.closest('li')?.hidden);
    // Linha de leitura: um quarto da tela abaixo do header (ou do topo, quando o
    // header já saiu da tela; ele não é fixo).
    const headerBottom = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
    const line = headerBottom + view.innerHeight * 0.25;
    const scroller = root.scrollingElement ?? root.documentElement;
    const atBottom = view.scrollY > 0 && Math.ceil(view.scrollY + view.innerHeight) >= scroller.scrollHeight;
    // No topo da página, vale sempre a primeira seção (Início).
    const index = view.scrollY <= 0
      ? 0
      : pickActiveIndex(visible.map(({ section }) => section.getBoundingClientRect()), line, atBottom);
    for (const link of links) link.removeAttribute('aria-current');
    visible[index]?.link.setAttribute('aria-current', 'true');
  };

  let frame = 0;
  const schedule = () => {
    if (frame) return;
    frame = view.requestAnimationFrame(() => {
      frame = 0;
      markActive();
    });
  };
  view.addEventListener('scroll', schedule, { passive: true });
  view.addEventListener('resize', schedule);
  view.addEventListener('hashchange', schedule);
  markActive();
}

if (typeof document !== 'undefined') initNav(document);
