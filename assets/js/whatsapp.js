// Monta links do WhatsApp (wa.me) com o número oficial de business.js.
// Função pura: não toca o DOM ao importar nem ao chamar.

import { WHATSAPP } from './business.js';

const WA_BASE = 'https://wa.me/';

/**
 * @param {string} [text] Mensagem pré-preenchida (opcional).
 * @returns {string} URL https://wa.me/<E.164>[?text=<texto codificado>]
 */
export function buildWhatsAppLink(text) {
  const url = `${WA_BASE}${WHATSAPP.e164}`;
  if (text === undefined || text === '') return url;
  if (typeof text !== 'string') throw new TypeError('A mensagem do WhatsApp precisa ser texto.');
  return `${url}?text=${encodeText(text)}`;
}

// Par válido (alto + baixo) é preservado; surrogate isolado é descartado.
// Sem lookbehind no regex: o Safari anterior ao 16.4 não o reconhece.
const SURROGATES = /([\uD800-\uDBFF][\uDC00-\uDFFF])|[\uD800-\uDFFF]/g;

// encodeURIComponent lança URIError com surrogate isolado. Onde existe,
// toWellFormed troca o isolado por U+FFFD; em navegador antigo, sem o método,
// o catch remove os isolados e codifica de novo.
function encodeText(text) {
  const wellFormed = typeof text.toWellFormed === 'function' ? text.toWellFormed() : text;
  try {
    return encodeURIComponent(wellFormed);
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    return encodeURIComponent(wellFormed.replace(SURROGATES, (_, pair) => pair ?? ''));
  }
}
