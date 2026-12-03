// Mensagem do orçamento (VK-012): texto simples, caracteres especiais,
// controles, quebras de linha e tamanho do link. Inclui a checagem estática
// de que nenhum JS de assets/js usa sink de HTML.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WHATSAPP } from '../../assets/js/business.js';
import { MAX_URL_LENGTH, buildQuoteLink, buildQuoteMessage, cleanLine, cleanText } from '../../assets/js/quote.js';
import { LIMITS } from '../../assets/js/validators.js';
import { buildWhatsAppLink } from '../../assets/js/whatsapp.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const textOf = (link) => new URL(link).searchParams.get('text');

const BASE = {
  nome: 'Ana Souza',
  empresa: 'ACME Ltda.',
  whatsapp: '47997224651',
  pilotos: 6,
  data: '2026-12-24',
  ocasiao: 'Corporativo',
  mensagem: 'Somos 12 pessoas.',
};

test('mensagem completa: uma linha por rótulo, data em DD/MM/AAAA e telefone formatado', () => {
  assert.equal(buildQuoteMessage(BASE), [
    'Olá! Quero um orçamento para empresas no Velocikart.',
    'Nome: Ana Souza',
    'Empresa: ACME Ltda.',
    'WhatsApp: (47) 99722-4651',
    'Pilotos: 6',
    'Data desejada: 24/12/2026',
    'Ocasião: Corporativo',
    'Mensagem: Somos 12 pessoas.',
  ].join('\n'));
});

test('campos opcionais vazios ficam fora da mensagem', () => {
  const message = buildQuoteMessage({ ...BASE, empresa: '', data: '', mensagem: '   ' });
  assert.doesNotMatch(message, /Empresa:|Data desejada:|Mensagem:/);
  assert.match(message, /^Pilotos: 6$/m);
});

test('acentos, emoji, &, #, ?, % e + chegam intactos depois de decodificar o link', () => {
  const dados = {
    ...BASE,
    nome: 'João Ção 🏎️ 👩‍👩‍👧',
    empresa: 'P&G #1 ? 100% + 50',
    mensagem: 'a=b&c=d #tag ?q=1 %20 %E9 / \\ "aspas" \'apóstrofo\'',
  };
  const link = buildQuoteLink(dados);
  assert.ok(link.startsWith(`https://wa.me/${WHATSAPP.e164}?text=`));
  assert.equal(new URL(link).hash, '', '# do usuário não pode virar fragmento');
  assert.deepEqual([...new URL(link).searchParams.keys()], ['text'], '& do usuário não pode criar parâmetro');
  assert.equal(textOf(link), buildQuoteMessage(dados));
  assert.match(textOf(link), /Nome: João Ção 🏎️ 👩‍👩‍👧/);
  assert.match(textOf(link), /Empresa: P&G #1 \? 100% \+ 50/);
  assert.equal(link, buildWhatsAppLink(buildQuoteMessage(dados)));
});

test('\\n nos campos de uma linha vira espaço; na mensagem, a quebra fica', () => {
  const message = buildQuoteMessage({
    ...BASE,
    nome: 'Ana\nSouza',
    empresa: 'ACME\r\nLtda.\u{2028}Filial',
    mensagem: 'linha 1\r\nlinha 2\n\n\n\nlinha 3\u{2029}fim',
  });
  assert.match(message, /^Nome: Ana Souza$/m);
  assert.match(message, /^Empresa: ACME Ltda\. Filial$/m);
  assert.ok(message.endsWith('Mensagem: linha 1\nlinha 2\n\nlinha 3\nfim'));
  // Um campo de uma linha não consegue forjar um rótulo novo.
  const forged = buildQuoteMessage({ ...BASE, nome: 'Ana\nPilotos: 999' });
  assert.equal(forged.match(/^Pilotos:/gm).length, 1);
});

test('caracteres de controle e de direção (bidi) saem; ZWJ dos emojis fica', () => {
  assert.equal(cleanLine('a\u0000b\u0007c\u001Bd\u007Fe\u0085f\u009Fg'), 'abcdefg');
  assert.equal(cleanLine('x\u{202E}y\u{2066}z\u{200F}w'), 'xyzw');
  assert.equal(cleanLine('a\u{061C}b\u{200B}c\u{2060}d\u{FEFF}e\u{E0041}f'), 'abcdef');
  assert.equal(cleanLine('a\tb   c'), 'a b c');
  assert.equal(cleanText('a\u0000\nb\u000B\fc'), 'a\nbc');
  assert.equal(cleanLine('👩‍👩‍👧'), '👩‍👩‍👧');
  const message = buildQuoteMessage({ ...BASE, nome: '\u0000Ana\u0008' });
  assert.match(message, /^Nome: Ana$/m);
  assert.doesNotMatch(message, /[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/);
});

test('texto com marcação HTML segue como texto simples', () => {
  const nome = '<script>alert(1)</script><img src=x onerror=alert(2)>';
  assert.match(buildQuoteMessage({ ...BASE, nome }), /^Nome: <script>alert\(1\)<\/script><img src=x onerror=alert\(2\)>$/m);
});

test('cada campo é cortado no limite, sem deixar meio emoji', () => {
  assert.equal(cleanLine('🏁'.repeat(50), 5), '🏁🏁');
  const message = buildQuoteMessage({ ...BASE, nome: 'n'.repeat(200), mensagem: 'm'.repeat(2000) });
  assert.match(message, new RegExp(`^Nome: n{${LIMITS.nameMax}}$`, 'm'));
  assert.ok(message.endsWith(`Mensagem: ${'m'.repeat(LIMITS.messageMax)}`));
});

test('pior caso (todos os campos no máximo, só caracteres de 3 bytes) cabe em MAX_URL_LENGTH', () => {
  const wide = '€'; // 3 bytes em UTF-8 → 9 caracteres codificados por unidade UTF-16
  const link = buildQuoteLink({
    nome: wide.repeat(LIMITS.nameMax * 3),
    empresa: wide.repeat(LIMITS.companyMax * 3),
    whatsapp: wide.repeat(50),
    pilotos: wide.repeat(10),
    data: '2026-12-24',
    ocasiao: wide.repeat(100),
    mensagem: `${wide.repeat(LIMITS.messageMax)}\n`.repeat(3),
  });
  assert.ok(link.length <= MAX_URL_LENGTH, `link com ${link.length} caracteres`);
  assert.ok(link.length > 5000, 'o teste precisa exercitar de fato o pior caso');
});

test('mensagem típica gera link curto', () => {
  assert.ok(buildQuoteLink(BASE).length < 600);
});

test('nenhum JS de assets/js usa sink de HTML (innerHTML, outerHTML, insertAdjacentHTML, document.write)', () => {
  const dir = join(root, 'assets/js');
  const files = readdirSync(dir).filter((name) => name.endsWith('.js'));
  assert.ok(files.includes('form.js') && files.includes('quote.js') && files.includes('validators.js'));
  const SINKS = /\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write(?:ln)?|createContextualFragment|DOMParser|srcdoc)\b|\beval\s*\(|new\s+Function\s*\(/;
  // Comentários que começam a linha não contam ("não usa innerHTML" é documentação).
  // Só esses: um // ou /* dentro de string ou no fim da linha nunca esconde código.
  const strip = (source) => source
    .replace(/^\s*\/\*[\s\S]*?\*\//gm, '')
    .replace(/^\s*\/\/.*$/gm, '');
  // Controles: sink com comentário no fim da linha ou depois de string com // continua visível.
  assert.match(strip('x.innerHTML = y; // c'), SINKS);
  assert.match(strip("const p = 'a//b'; el.innerHTML = x;"), SINKS);
  assert.match(strip("const p = '/*'; el.innerHTML = x; '*/';"), SINKS);
  assert.doesNotMatch(strip('// Não usa innerHTML.\n/* nem innerHTML */'), SINKS);
  const offenders = files.filter((name) => SINKS.test(strip(readFileSync(join(dir, name), 'utf8'))));
  assert.deepEqual(offenders, []);
});

test('o formulário não grava em storage nem faz requisição de rede', () => {
  for (const name of ['form.js', 'quote.js', 'validators.js']) {
    const source = readFileSync(join(root, 'assets/js', name), 'utf8');
    assert.doesNotMatch(source, /\b(?:localStorage|sessionStorage|indexedDB|document\.cookie|fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource)\b/, name);
  }
});

test('o link sem JavaScript do index.html é o buildWhatsAppLink() sem mensagem', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const region = /<!-- @region VK-012 quote:start -->([\s\S]*?)<!-- @region VK-012 quote:end -->/.exec(html)[1];
  const fallback = /<p class="quote-fallback">\s*<a ([^>]+)>/.exec(region)?.[1];
  assert.ok(fallback, 'link de fallback ausente');
  assert.match(fallback, new RegExp(`href="${buildWhatsAppLink().replace(/[.?]/g, '\\$&')}"`));
  assert.match(fallback, /target="_blank"/);
  assert.match(fallback, /rel="noopener noreferrer"/);
  assert.match(region, /<form class="quote-form"[^>]*\snovalidate[\s>]/);
  assert.match(region, /<form class="quote-form"[^>]*\shidden[\s>]/);
  assert.match(region, /<a class="[^"]*modal-open"[^>]*target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(/<a class="[^"]*modal-open"[^>]*>/.exec(region)[0], /\shref=/, 'o href do "Abrir" vem por propriedade');
});
