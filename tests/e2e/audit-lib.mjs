// Funções de medição da auditoria (VK-021), executadas DENTRO da página.
// `installAudit` é serializada com toString() e avaliada pelo CDP; por isso
// não pode usar nada de fora do próprio corpo. Ela expõe `window.__vkAudit`.
//
// Contraste: WCAG 2.x (luminância relativa). A cor de fundo efetiva de um
// elemento é a composição dos fundos dele e dos ancestrais até o primeiro
// opaco. Imagens de fundo e o canvas da bandeira não entram (a bandeira é
// tratada à parte, no relatório: alfa máximo de 10% no Dark e 8% no Light).

export function installAudit() {
  const parse = (value) => {
    const match = /rgba?\(([^)]+)\)/.exec(value ?? '');
    if (!match) return null;
    const parts = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
  };

  // Compõe `top` (com alfa) sobre `bottom` (opaco).
  const over = (top, bottom) => {
    const a = top[3];
    return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat(1);
  };

  const luminance = ([r, g, b]) => {
    const lin = (c) => {
      const s = c / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };

  const ratio = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
  };

  const hex = (c) => '#' + c.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase();

  // Fundo da página (o <body> é opaco nas três páginas; sem ele, branco).
  const pageBackground = () => {
    const body = parse(getComputedStyle(document.body).backgroundColor);
    return body && body[3] >= 1 ? body : [255, 255, 255, 1];
  };

  // Atrás de um diálogo modal: o véu (::backdrop) composto sobre a página.
  const backdropOf = (dialog) => {
    const scrim = parse(getComputedStyle(dialog, '::backdrop').backgroundColor);
    return scrim && scrim[3] > 0 ? over(scrim, pageBackground()) : pageBackground();
  };

  // Fundo efetivo (opaco) atrás de `el`, incluindo o próprio fundo dele.
  // Só background-color: box-shadow e background-image não entram.
  function backgroundOf(el, { includeSelf = true } = {}) {
    const layers = [];
    let base = null;
    let node = includeSelf ? el : el.parentElement;
    // Fora do próprio diálogo aberto fica o véu, não o pai no DOM.
    if (!includeSelf && el.matches?.('dialog[open]')) {
      node = null;
      base = backdropOf(el);
    }
    while (node && node.nodeType === 1) {
      const bg = parse(getComputedStyle(node).backgroundColor);
      if (bg && bg[3] > 0) {
        layers.push(bg);
        if (bg[3] >= 1) break;
      }
      if (node.matches?.('dialog[open]')) {
        base = backdropOf(node);
        break;
      }
      node = node.parentElement;
    }
    return layers.reverse().reduce((acc, layer) => over(layer, acc), base ?? pageBackground());
  }

  const isVisuallyHidden = (el) => {
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (s.clipPath === 'inset(50%)' || (s.position === 'absolute' && parseFloat(s.width) <= 1 && parseFloat(s.height) <= 1)) return true;
      if (s.visibility === 'hidden' || s.opacity === '0') return true;
    }
    return false;
  };

  const isRendered = (el) => el.getClientRects().length > 0 && !isVisuallyHidden(el);

  const describe = (el) => {
    if (!el || el === document.body) return 'body';
    const cls = el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '';
    const extra = el.id ? '#' + el.id : el.getAttribute('href') ? `[href="${el.getAttribute('href').slice(0, 40)}"]` : el.dataset?.themeValue ? `[${el.dataset.themeValue}]` : '';
    return el.tagName.toLowerCase() + cls + extra;
  };

  // Texto: todo elemento com nó de texto próprio e visível.
  function textContrast() {
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!el || seen.has(el) || !node.textContent.trim()) continue;
      if (el.closest('script, style, noscript, template, option')) continue;
      seen.add(el);
      if (!isRendered(el)) continue;
      const s = getComputedStyle(el);
      const fg = parse(s.color);
      const bg = backgroundOf(el);
      const color = fg[3] < 1 ? over(fg, bg) : fg;
      const size = parseFloat(s.fontSize);
      const weight = Number(s.fontWeight) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      const min = large ? 3 : 4.5;
      out.push({ el: describe(el), text: node.textContent.trim().slice(0, 40), fg: hex(color), bg: hex(bg), ratio: ratio(color, bg), min, size, weight });
    }
    // Placeholders.
    for (const field of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
      if (!isRendered(field)) continue;
      const fg = parse(getComputedStyle(field, '::placeholder').color);
      const bg = backgroundOf(field);
      out.push({ el: describe(field) + '::placeholder', text: field.placeholder, fg: hex(fg), bg: hex(bg), ratio: ratio(fg, bg), min: 4.5, size: parseFloat(getComputedStyle(field).fontSize) });
    }
    return out;
  }

  // Cor de uma borda do elemento contra o fundo atrás dele (1.4.11).
  function borderContrast(el, side = 'bottom') {
    const s = getComputedStyle(el);
    const width = parseFloat(s.getPropertyValue(`border-${side}-width`));
    const color = parse(s.getPropertyValue(`border-${side}-color`));
    const bg = backgroundOf(el, { includeSelf: false });
    if (!color || !(width > 0) || color[3] === 0) return { el: describe(el), side, width: width || 0, none: true };
    const c = color[3] < 1 ? over(color, bg) : color;
    return { el: describe(el), side, width, style: s.getPropertyValue(`border-${side}-style`), fg: hex(c), bg: hex(bg), ratio: ratio(c, bg) };
  }

  // Preenchimento do próprio elemento contra o fundo do pai (botão amarelo etc.).
  function fillContrast(el) {
    const own = parse(getComputedStyle(el).backgroundColor);
    const bg = backgroundOf(el, { includeSelf: false });
    if (!own || own[3] === 0) return { el: describe(el), none: true };
    return { el: describe(el), fg: hex(own), bg: hex(bg), ratio: ratio(own, bg) };
  }

  // Anel de foco do elemento ativo contra o fundo em volta (fora do elemento).
  function focusRing(el = document.activeElement) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const raw = parse(s.outlineColor);
    const bg = backgroundOf(el, { includeSelf: false });
    // Contorno transparente não conta; semitransparente é composto com o fundo.
    const color = !raw || raw[3] === 0 ? null : raw[3] < 1 ? over(raw, bg) : raw;
    // Link que quebra em duas linhas: o centro da caixa toda cai entre as
    // linhas; vale o centro do primeiro trecho.
    const box = el.getClientRects()[0] ?? r;
    const centerX = box.left + box.width / 2;
    const centerY = box.top + box.height / 2;
    const hit = document.elementFromPoint(Math.min(Math.max(centerX, 0), innerWidth - 1), Math.min(Math.max(centerY, 0), innerHeight - 1));
    const obscured = !(hit && (hit === el || el.contains(hit)));
    return {
      el: describe(el),
      focusVisible: el.matches(':focus-visible'),
      style: s.outlineStyle,
      width: parseFloat(s.outlineWidth),
      offset: parseFloat(s.outlineOffset),
      fg: color ? hex(color) : null,
      bg: hex(bg),
      ratio: color ? ratio(color, bg) : 0,
      rect: { top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width), height: Math.round(r.height) },
      inViewport: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth,
      obscuredBy: obscured ? describe(hit) : null,
    };
  }

  // Focáveis visíveis na ordem do documento.
  function focusables() {
    const sel = 'a[href], button, input, select, textarea, summary, [tabindex]';
    return [...document.querySelectorAll(sel)]
      .filter((el) => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden')
      .filter((el) => !el.closest('dialog:not([open]), [inert]'));
  }

  // Alvos (2.5.8): 24×24, ou exceção de espaçamento / em linha.
  function targets() {
    return focusables().map((el) => {
      const r = el.getBoundingClientRect();
      const display = getComputedStyle(el).display;
      const inline = display === 'inline' && el.parentElement && /\S/.test([...el.parentElement.childNodes].filter((n) => n !== el).map((n) => n.textContent).join(''));
      return { el: describe(el), width: Math.round(r.width * 10) / 10, height: Math.round(r.height * 10) / 10, inline, skip: el.matches('.site-header__skip') };
    });
  }

  function headings() {
    return [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
      .filter((h) => h.getClientRects().length > 0)
      .map((h) => ({ level: Number(h.tagName[1]), text: h.textContent.trim() }));
  }

  // Excesso horizontal e conteúdo cortado (overflow escondido com conteúdo maior).
  function overflow() {
    const doc = document.documentElement;
    const clipped = [];
    for (const el of document.querySelectorAll('body *')) {
      if (!isRendered(el)) continue;
      const s = getComputedStyle(el);
      const hides = (v) => v === 'hidden' || v === 'clip';
      if (el.matches('.visually-hidden, canvas, svg, svg *, input, textarea, select')) continue;
      if ((hides(s.overflowX) && el.scrollWidth > el.clientWidth + 1) || (hides(s.overflowY) && el.scrollHeight > el.clientHeight + 1)) {
        clipped.push({ el: describe(el), scrollW: el.scrollWidth, clientW: el.clientWidth, scrollH: el.scrollHeight, clientH: el.clientHeight });
      }
    }
    // Elementos que saem pela direita da janela.
    const outside = [...document.querySelectorAll('body *')]
      .filter((el) => isRendered(el) && !el.matches('.site-header__skip, .visually-hidden'))
      .filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1)
      .map(describe)
      .slice(0, 10);
    return { horizontal: doc.scrollWidth - doc.clientWidth, clipped, outside };
  }

  window.__vkAudit = { parse, ratio, hex, backgroundOf, textContrast, borderContrast, fillContrast, focusRing, focusables, targets, headings, overflow, describe };
  return true;
}

export const AUDIT_SOURCE = `(${installAudit.toString()})()`;
