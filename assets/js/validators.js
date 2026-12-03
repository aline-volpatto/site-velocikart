// Validadores do formulário de orçamento (VK-012). Só funções puras:
// não tocam o DOM, não leem o relógio sozinhas e não guardam estado.
//
// Cada validador devolve { ok: true, value } com o valor normalizado ou
// { ok: false, error } com a mensagem sem o prefixo "Erro:" (o form.js o
// acrescenta). Tamanhos contam unidades UTF-16, como o atributo maxlength.

import { MAX_PILOTS_PER_HEAT } from './business.js';

export const LIMITS = Object.freeze({
  nameMin: 2,
  nameMax: 80,
  companyMax: 80,
  phoneInputMax: 20,
  // Capacidade da bateria: fonte única em business.js (MAX_PILOTS_PER_HEAT).
  pilotsMin: 1,
  pilotsMax: MAX_PILOTS_PER_HEAT,
  messageMax: 500,
});

export const OCCASIONS = Object.freeze(['Confraternização', 'Aniversário', 'Corporativo', 'Outro']);

export const TIME_ZONE = 'America/Sao_Paulo';

// Caracteres que não aparecem mas mudam ou disfarçam o texto: controles C0/C1
// (exceto \t e \n, tratados à parte), marcas e isolamentos bidi (U+061C,
// U+200E/F, U+202A–202E, U+2066–2069), invisíveis de largura zero (U+200B,
// U+2060–2064, U+FEFF) e caracteres de tag (U+E0000–E007F). O ZWJ (U+200D)
// fica: ele monta emojis. Compartilhado com quote.js.
export const INVISIBLE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u{061C}\u{200B}\u{200E}\u{200F}\u{202A}-\u{202E}\u{2060}-\u{2064}\u{2066}-\u{2069}\u{FEFF}\u{E0000}-\u{E007F}]/gu;

const ok = (value) => ({ ok: true, value });
const fail = (error) => ({ ok: false, error });
const asText = (value) => (typeof value === 'string' ? value : value == null ? '' : String(value));

export function validateName(value) {
  // Valida o mesmo texto que vai para a mensagem: sem os caracteres invisíveis.
  const name = asText(value).replace(INVISIBLE, '').trim();
  if (name === '') return fail('Informe seu nome.');
  if (name.length < LIMITS.nameMin || name.length > LIMITS.nameMax) {
    return fail(`O nome precisa ter de ${LIMITS.nameMin} a ${LIMITS.nameMax} caracteres.`);
  }
  return ok(name);
}

export function validateCompany(value) {
  const company = asText(value).trim();
  if (company.length > LIMITS.companyMax) {
    return fail(`O nome da empresa pode ter até ${LIMITS.companyMax} caracteres.`);
  }
  return ok(company);
}

/**
 * Reduz o telefone a dígitos nacionais: tira máscara, o +55 e o 0 de operadora.
 * Devolve null quando há caractere fora de dígitos, espaço, ( ) + - e ponto.
 */
export function normalizePhone(value) {
  const text = asText(value).trim();
  if (text.length > LIMITS.phoneInputMax || /[^\d\s()+.-]/.test(text)) return null;
  let digits = text.replace(/\D/g, '');
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) digits = digits.slice(2);
  else if ((digits.length === 11 || digits.length === 12) && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

export function validatePhone(value) {
  const message = 'Informe um WhatsApp com DDD.';
  const digits = normalizePhone(value);
  if (!digits || !/^\d{10,11}$/.test(digits)) return fail(message);
  const ddd = Number(digits.slice(0, 2));
  if (ddd < 11 || ddd > 99) return fail(message);
  return ok(digits);
}

/** (47) 99722-4651 ou (47) 3366-1234, a partir de 10 ou 11 dígitos. */
export function formatPhone(digits) {
  const match = /^(\d{2})(\d{4,5})(\d{4})$/.exec(asText(digits));
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : asText(digits);
}

export function validatePilots(value) {
  const message = `Informe quantos pilotos, de ${LIMITS.pilotsMin} a ${LIMITS.pilotsMax}.`;
  const text = asText(value).trim();
  if (!/^\d{1,3}$/.test(text)) return fail(message);
  const pilots = Number(text);
  if (pilots < LIMITS.pilotsMin || pilots > LIMITS.pilotsMax) return fail(message);
  return ok(pilots);
}

/** Data de hoje (AAAA-MM-DD) no fuso de Porto Belo, a partir do instante `now`. */
export function todayInSaoPaulo(now) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function isRealDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Data opcional. Vazia é válida; preenchida, precisa existir e não ser passada.
 * @param {string} value AAAA-MM-DD (valor do <input type="date">)
 * @param {string} today AAAA-MM-DD de hoje em America/Sao_Paulo (todayInSaoPaulo)
 */
export function validateDate(value, today) {
  const date = asText(value).trim();
  if (date === '') return ok('');
  if (!isRealDate(date)) return fail('Informe uma data válida.');
  if (date < today) return fail('Escolha uma data a partir de hoje.');
  return ok(date);
}

export function validateOccasion(value) {
  const occasion = asText(value);
  return OCCASIONS.includes(occasion) ? ok(occasion) : fail('Escolha a ocasião.');
}

export function validateMessage(value) {
  const message = asText(value).trim();
  if (message.length > LIMITS.messageMax) {
    return fail(`A mensagem pode ter até ${LIMITS.messageMax} caracteres.`);
  }
  return ok(message);
}

// Ordem dos campos no formulário: o primeiro erro recebe o foco.
export const QUOTE_FIELDS = Object.freeze(['nome', 'empresa', 'whatsapp', 'pilotos', 'data', 'ocasiao', 'mensagem']);

/**
 * Valida todos os campos.
 * @param {Record<string, string>} raw valores digitados, pelos nomes de QUOTE_FIELDS
 * @param {string} today AAAA-MM-DD de hoje em America/Sao_Paulo
 * @returns {{ valid: boolean, values: Record<string, unknown>, errors: Record<string, string> }}
 */
export function validateQuote(raw, today) {
  const results = {
    nome: validateName(raw.nome),
    empresa: validateCompany(raw.empresa),
    whatsapp: validatePhone(raw.whatsapp),
    pilotos: validatePilots(raw.pilotos),
    data: validateDate(raw.data, today),
    ocasiao: validateOccasion(raw.ocasiao),
    mensagem: validateMessage(raw.mensagem),
  };
  const values = {};
  const errors = {};
  for (const field of QUOTE_FIELDS) {
    const result = results[field];
    if (result.ok) values[field] = result.value;
    else errors[field] = result.error;
  }
  return { valid: Object.keys(errors).length === 0, values, errors };
}
