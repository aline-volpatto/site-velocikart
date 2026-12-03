// Mensagem de orçamento para o WhatsApp (VK-012). Funções puras: não tocam o
// DOM. A codificação da URL fica com buildWhatsAppLink (whatsapp.js).

import { buildWhatsAppLink } from './whatsapp.js';
import { LIMITS, formatPhone, normalizePhone } from './validators.js';

// Teto do link inteiro. Com os limites de LIMITS, o pior caso (todos os campos
// no máximo, só com caracteres de 3 bytes em UTF-8) fica em torno de 6.500
// caracteres; 8.000 deixa folga e cabe no limite usual de servidores (8 KB).
export const MAX_URL_LENGTH = 8000;

const QUOTE_INTRO = 'Olá! Quero um orçamento para empresas no Velocikart.';

// Caracteres de controle C0/C1 (exceto \t e \n, tratados à parte) e controles
// de direção bidi, que podem disfarçar o texto. O ZWJ (U+200D) fica: ele monta emojis.
const CONTROL = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u{200E}\u{200F}\u{202A}-\u{202E}\u{2066}-\u{2069}]/gu;
const LINE_BREAKS = /\r\n|[\r\n\u{2028}\u{2029}]/gu;

const asText = (value) => (typeof value === 'string' ? value : value == null ? '' : String(value));

// Corta em `max` unidades UTF-16 sem deixar meio emoji no fim.
function clamp(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return /[\uD800-\uDBFF]$/.test(cut) ? cut.slice(0, -1) : cut;
}

/** Campo de uma linha: quebras e tabs viram espaço; controles saem; espaços repetidos viram um. */
export function cleanLine(value, max = Infinity) {
  const text = asText(value)
    .replace(LINE_BREAKS, ' ')
    .replace(/\t/g, ' ')
    .replace(CONTROL, '')
    .replace(/ {2,}/g, ' ')
    .trim();
  return clamp(text, max).trim();
}

/** Texto livre: mantém as quebras (no máximo uma linha em branco seguida); controles saem. */
export function cleanText(value, max = Infinity) {
  const text = asText(value)
    .replace(LINE_BREAKS, '\n')
    .replace(/\t/g, ' ')
    .replace(CONTROL, '')
    .split('\n')
    .map((line) => line.replace(/ {2,}/g, ' ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return clamp(text, max).trim();
}

function formatDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(asText(iso).trim());
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

/**
 * Monta o texto simples do pedido, com um rótulo por linha. Campos opcionais
 * vazios ficam de fora.
 * @param {{ nome?: string, empresa?: string, whatsapp?: string, pilotos?: number|string,
 *           data?: string, ocasiao?: string, mensagem?: string }} dados
 */
export function buildQuoteMessage(dados = {}) {
  const phone = normalizePhone(dados.whatsapp);
  const lines = [
    QUOTE_INTRO,
    ['Nome', cleanLine(dados.nome, LIMITS.nameMax)],
    ['Empresa', cleanLine(dados.empresa, LIMITS.companyMax)],
    ['WhatsApp', phone ? formatPhone(phone) : cleanLine(dados.whatsapp, LIMITS.phoneInputMax)],
    ['Pilotos', cleanLine(dados.pilotos, 3)],
    ['Data desejada', formatDate(dados.data)],
    ['Ocasião', cleanLine(dados.ocasiao, 40)],
    ['Mensagem', cleanText(dados.mensagem, LIMITS.messageMax)],
  ];
  return lines
    .filter((line) => typeof line === 'string' || line[1] !== '')
    .map((line) => (typeof line === 'string' ? line : `${line[0]}: ${line[1]}`))
    .join('\n');
}

/** Link wa.me com a mensagem do pedido, sempre dentro de MAX_URL_LENGTH. */
export function buildQuoteLink(dados = {}) {
  const link = buildWhatsAppLink(buildQuoteMessage(dados));
  if (link.length > MAX_URL_LENGTH) throw new RangeError('A mensagem do orçamento ficou longa demais.');
  return link;
}
