import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ADDRESS,
  DEFAULT_WHATSAPP_MESSAGE,
  INSTAGRAM,
  OPENING_HOURS,
  OPENING_HOURS_SCHEMA,
  WHATSAPP,
} from '../../assets/js/business.js';
import { buildWhatsAppLink } from '../../assets/js/whatsapp.js';

const BASE = `https://wa.me/${WHATSAPP.e164}`;
const textOf = (link) => new URL(link).searchParams.get('text');

test('os dados de negócio são os confirmados e ficam congelados', () => {
  assert.deepEqual({ ...WHATSAPP }, {
    international: '+55 47 99722-4651',
    e164: '5547997224651',
    display: '(47) 99722-4651',
  });
  assert.equal(INSTAGRAM.handle, 'velocikart.racing');
  assert.equal(ADDRESS.street, 'Av. Gov. Celso Ramos, 345');
  assert.equal(`${ADDRESS.district} · ${ADDRESS.city}/${ADDRESS.state}`, 'Perequê · Porto Belo/SC');
  assert.deepEqual({ ...OPENING_HOURS }, {
    openDays: 'quarta a domingo',
    opens: '15h',
    closes: '21h',
    closedDays: 'segunda e terça',
  });
  for (const data of [WHATSAPP, INSTAGRAM, ADDRESS, OPENING_HOURS]) assert.ok(Object.isFrozen(data));
});

test('o E.164 corresponde ao número internacional', () => {
  assert.equal(WHATSAPP.international.replace(/\D/g, ''), WHATSAPP.e164);
  assert.ok(WHATSAPP.international.replace(/\D/g, '').endsWith(WHATSAPP.display.replace(/\D/g, '')));
});

test('usa o número de business.js e omite ?text quando não há mensagem', () => {
  assert.equal(buildWhatsAppLink(), BASE);
  assert.equal(buildWhatsAppLink(''), BASE);
  assert.ok(buildWhatsAppLink('oi').startsWith(`${BASE}?text=`));
});

test('codifica acentos, emoji e quebra de linha', () => {
  const message = 'Olá! Quero agendar 🏁\nBateria às 15h';
  const link = buildWhatsAppLink(message);
  assert.equal(link, `${BASE}?text=Ol%C3%A1!%20Quero%20agendar%20%F0%9F%8F%81%0ABateria%20%C3%A0s%2015h`);
  assert.equal(textOf(link), message);
});

test('caracteres reservados não quebram a URL (& # ? % =)', () => {
  const message = 'Pilotos & amigos #1? 100% = ok';
  const link = buildWhatsAppLink(message);
  assert.doesNotMatch(link.slice(BASE.length + '?text='.length), /[&#?%=](?![0-9A-F]{2})/);
  assert.equal(new URL(link).hash, '');
  assert.deepEqual([...new URL(link).searchParams.keys()], ['text']);
  assert.equal(textOf(link), message);
});

test('surrogate solto vira U+FFFD em vez de lançar URIError', () => {
  assert.equal(textOf(buildWhatsAppLink('a\uD800b')), 'a�b');
});

test('sem String.prototype.toWellFormed (navegador antigo), remove o surrogate isolado', () => {
  const original = Object.getOwnPropertyDescriptor(String.prototype, 'toWellFormed');
  delete String.prototype.toWellFormed;
  try {
    assert.equal(typeof 'x'.toWellFormed, 'undefined');
    assert.equal(textOf(buildWhatsAppLink('a\uD800b')), 'ab');
    assert.equal(textOf(buildWhatsAppLink('\uDC00x🏁y\uD83C')), 'x🏁y');
    assert.equal(textOf(buildWhatsAppLink('Olá 🏁')), 'Olá 🏁');
  } finally {
    if (original) Object.defineProperty(String.prototype, 'toWellFormed', original);
  }
  assert.equal(typeof 'x'.toWellFormed, 'function');
});

test('mensagem padrão do WhatsApp (v3) gera link válido', () => {
  assert.equal(DEFAULT_WHATSAPP_MESSAGE, 'Olá! Quero agendar uma bateria no Velocikart.');
  assert.equal(textOf(buildWhatsAppLink(DEFAULT_WHATSAPP_MESSAGE)), DEFAULT_WHATSAPP_MESSAGE);
});

test('horários no formato do schema.org batem com OPENING_HOURS', () => {
  assert.deepEqual(
    { ...OPENING_HOURS_SCHEMA, dayOfWeek: [...OPENING_HOURS_SCHEMA.dayOfWeek] },
    { dayOfWeek: ['Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '15:00', closes: '21:00' },
  );
  assert.ok(Object.isFrozen(OPENING_HOURS_SCHEMA));
  assert.ok(Object.isFrozen(OPENING_HOURS_SCHEMA.dayOfWeek));
  for (const key of ['opens', 'closes']) {
    assert.match(OPENING_HOURS_SCHEMA[key], /^([01]\d|2[0-3]):[0-5]\d$/);
    assert.equal(OPENING_HOURS_SCHEMA[key], `${OPENING_HOURS[key].replace('h', '').padStart(2, '0')}:00`);
  }
});

test('rejeita mensagem que não é texto', () => {
  assert.throws(() => buildWhatsAppLink(42), TypeError);
  assert.throws(() => buildWhatsAppLink(null), TypeError);
});
