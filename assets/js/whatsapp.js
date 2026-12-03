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
  // toWellFormed troca surrogates soltos por U+FFFD; sem isso, encodeURIComponent lança URIError.
  return `${url}?text=${encodeURIComponent(text.toWellFormed())}`;
}
