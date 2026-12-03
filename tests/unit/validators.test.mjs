// Validadores do orçamento (VK-012): limites válidos e inválidos de cada regra.
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  LIMITS,
  OCCASIONS,
  QUOTE_FIELDS,
  formatPhone,
  normalizePhone,
  todayInSaoPaulo,
  validateCompany,
  validateDate,
  validateMessage,
  validateName,
  validateOccasion,
  validatePhone,
  validatePilots,
  validateQuote,
} from '../../assets/js/validators.js';
import { MAX_PILOTS_PER_HEAT } from '../../assets/js/business.js';

const accepts = (result, value) => {
  assert.equal(result.ok, true, JSON.stringify(result));
  if (value !== undefined) assert.deepEqual(result.value, value);
};
const rejects = (result) => {
  assert.equal(result.ok, false, JSON.stringify(result));
  assert.equal(typeof result.error, 'string');
  assert.doesNotMatch(result.error, /^Erro:/, 'o prefixo "Erro:" é do form.js');
};

test('limites: até 8 pilotos (confirmado) e os tamanhos batem com o HTML', () => {
  assert.deepEqual({ ...LIMITS }, {
    nameMin: 2, nameMax: 80, companyMax: 80, phoneInputMax: 20, pilotsMin: 1, pilotsMax: 8, messageMax: 500,
  });
  assert.ok(Object.isFrozen(LIMITS));
  assert.equal(LIMITS.pilotsMax, MAX_PILOTS_PER_HEAT, 'pilotsMax vem de business.js');
  assert.deepEqual([...OCCASIONS], ['Confraternização', 'Aniversário', 'Corporativo', 'Outro']);
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const attr = (id, name) => new RegExp(`id="quote-${id}"[^>]*\\s${name}="(\\d+)"`).exec(html)?.[1];
  assert.equal(Number(attr('nome', 'minlength')), LIMITS.nameMin);
  assert.equal(Number(attr('nome', 'maxlength')), LIMITS.nameMax);
  assert.equal(Number(attr('empresa', 'maxlength')), LIMITS.companyMax);
  assert.equal(Number(attr('whatsapp', 'maxlength')), LIMITS.phoneInputMax);
  assert.equal(Number(attr('pilotos', 'min')), LIMITS.pilotsMin);
  assert.equal(Number(attr('pilotos', 'max')), LIMITS.pilotsMax);
  assert.equal(Number(attr('mensagem', 'maxlength')), LIMITS.messageMax);
});

test('nome feito só de caracteres invisíveis é rejeitado', () => {
  rejects(validateName('\u{202E}\u{202E}'));
  rejects(validateName('\u{200B}\u{FEFF}\u{2060}'));
  rejects(validateName('A\u{200B}'));
  assert.equal(validateName('A\u{200B}na').value, 'Ana');
});

test('nome: obrigatório, de 2 a 80 caracteres depois do trim', () => {
  rejects(validateName(''));
  rejects(validateName('   '));
  rejects(validateName(undefined));
  rejects(validateName('A'));
  rejects(validateName('  A  '));
  accepts(validateName('Al'), 'Al');
  accepts(validateName('  Ana Souza  '), 'Ana Souza');
  accepts(validateName('x'.repeat(80)));
  rejects(validateName('x'.repeat(81)));
  accepts(validateName('José Ação 🏁'));
});

test('empresa: opcional, até 80 caracteres', () => {
  accepts(validateCompany(''), '');
  accepts(validateCompany(undefined), '');
  accepts(validateCompany(' ACME '), 'ACME');
  accepts(validateCompany('e'.repeat(80)));
  rejects(validateCompany('e'.repeat(81)));
});

test('WhatsApp: normaliza máscara, +55 e 0 de operadora', () => {
  assert.equal(normalizePhone('(47) 99722-4651'), '47997224651');
  assert.equal(normalizePhone('+55 47 99722-4651'), '47997224651');
  assert.equal(normalizePhone('55 47 3366-1234'), '4733661234');
  assert.equal(normalizePhone('047 99722.4651'), '47997224651');
  assert.equal(normalizePhone('47a997224651'), null);
  assert.equal(normalizePhone('1'.repeat(21)), null);
});

test('WhatsApp: 10 ou 11 dígitos com DDD de 11 a 99', () => {
  accepts(validatePhone('(47) 99722-4651'), '47997224651');
  accepts(validatePhone('47 3366-1234'), '4733661234');
  accepts(validatePhone('11 2345-6789'), '1123456789');
  accepts(validatePhone('99 99999-9999'), '99999999999');
  accepts(validatePhone('+55 (47) 99722-4651'), '47997224651');
  rejects(validatePhone(''));
  rejects(validatePhone('(47) 9'));
  rejects(validatePhone('472345678')); // 9 dígitos
  rejects(validatePhone('479972246512')); // 12 dígitos sem 55 nem 0
  rejects(validatePhone('10 2345-6789')); // DDD 10
  rejects(validatePhone('00 2345-6789'));
  rejects(validatePhone('47 9972-46x1'));
  rejects(validatePhone('<script>'));
});

test('formatPhone: (DD) NNNNN-NNNN ou (DD) NNNN-NNNN', () => {
  assert.equal(formatPhone('47997224651'), '(47) 99722-4651');
  assert.equal(formatPhone('4733661234'), '(47) 3366-1234');
  assert.equal(formatPhone('123'), '123');
});

test('pilotos: inteiro de 1 a 8', () => {
  rejects(validatePilots(''));
  rejects(validatePilots('0'));
  accepts(validatePilots('1'), 1);
  accepts(validatePilots(' 6 '), 6);
  accepts(validatePilots('8'), 8);
  accepts(validatePilots(8), 8);
  rejects(validatePilots('9'));
  rejects(validatePilots('100'));
  rejects(validatePilots('1000'));
  rejects(validatePilots('-1'));
  rejects(validatePilots('2.5'));
  rejects(validatePilots('1e2'));
  rejects(validatePilots('doze'));
});

test('hoje em America/Sao_Paulo, inclusive na virada do dia em UTC', () => {
  // 02:30 UTC de 04/12 ainda é 03/12 em São Paulo (UTC-3).
  assert.equal(todayInSaoPaulo(new Date('2026-12-04T02:30:00Z')), '2026-12-03');
  assert.equal(todayInSaoPaulo(new Date('2026-12-04T03:00:00Z')), '2026-12-04');
  assert.equal(todayInSaoPaulo(new Date('2027-01-01T02:59:59Z')), '2026-12-31');
});

test('data: opcional; se preenchida, existe e não é passada', () => {
  const today = '2026-12-03';
  accepts(validateDate('', today), '');
  accepts(validateDate(undefined, today), '');
  accepts(validateDate('2026-12-03', today), '2026-12-03');
  accepts(validateDate('2026-12-04', today));
  accepts(validateDate('2028-02-29', today));
  rejects(validateDate('2026-12-02', today));
  rejects(validateDate('2025-12-31', today));
  rejects(validateDate('2027-02-29', today));
  rejects(validateDate('2026-13-01', today));
  rejects(validateDate('03/12/2026', today));
  rejects(validateDate('amanhã', today));
});

test('ocasião: só as quatro opções do select', () => {
  for (const occasion of OCCASIONS) accepts(validateOccasion(occasion), occasion);
  rejects(validateOccasion(''));
  rejects(validateOccasion('outro'));
  rejects(validateOccasion('Casamento'));
});

test('mensagem: opcional, até 500 caracteres', () => {
  accepts(validateMessage(''), '');
  accepts(validateMessage('m'.repeat(500)));
  rejects(validateMessage('m'.repeat(501)));
  accepts(validateMessage(`  ${'m'.repeat(500)}  `), 'm'.repeat(500));
});

test('validateQuote: junta os resultados e preserva a ordem dos campos', () => {
  const today = '2026-12-03';
  const valid = validateQuote({
    nome: ' Ana ', empresa: '', whatsapp: '(47) 99722-4651', pilotos: '6',
    data: '', ocasiao: 'Corporativo', mensagem: '',
  }, today);
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
  assert.deepEqual(valid.values, {
    nome: 'Ana', empresa: '', whatsapp: '47997224651', pilotos: 6, data: '', ocasiao: 'Corporativo', mensagem: '',
  });

  const invalid = validateQuote({ nome: '', whatsapp: '9', pilotos: '0', data: '2020-01-01', ocasiao: 'Corporativo' }, today);
  assert.equal(invalid.valid, false);
  assert.deepEqual(Object.keys(invalid.errors), ['nome', 'whatsapp', 'pilotos', 'data']);
  assert.deepEqual(QUOTE_FIELDS.filter((f) => f in invalid.errors), Object.keys(invalid.errors));
});
