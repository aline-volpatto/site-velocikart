// Seção Baterias (VK-010): o HTML estático precisa bater com os dados
// confirmados em heats.js e com o link de buildWhatsAppLink, sem os exemplos
// inventados da v3. Lê o HTML como texto, sem navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as heats from '../../assets/js/heats.js';
import { DEFAULT_WHATSAPP_MESSAGE, MAX_PILOTS_PER_HEAT } from '../../assets/js/business.js';
import { LIMITS } from '../../assets/js/validators.js';
import { buildWhatsAppLink } from '../../assets/js/whatsapp.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const html = readFileSync(`${root}index.html`, 'utf8');
const region = html.match(/<!-- @region VK-010 heats:start -->([\s\S]*?)<!-- @region VK-010 heats:end -->/)?.[1] ?? '';

// Exemplos da v3 que não foram confirmados.
const FORBIDDEN = [
  'Bateria individual', 'Entre amigos', 'Grand Prix',
  'Para quem quer sentir a pista', 'Grupo fechado', 'Classificação e corrida',
];

const ctaOf = (source) => source.match(/<a\b[^>]*\bclass="[^"]*\bheats-cta\b[^"]*"[^>]*>/)?.[0] ?? '';
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

test('heats.js só exporta os dados confirmados (15 min, R$ 85,00 por piloto, 8 pilotos)', () => {
  assert.deepEqual(Object.keys(heats).sort(), ['HEATS', 'MAX_PILOTS_PER_HEAT']);
  assert.deepEqual(heats.HEATS, [{ minutes: 15, pricePerPilot: 'R$ 85,00' }]);
  assert.equal(heats.MAX_PILOTS_PER_HEAT, 8);
  assert.ok(Object.isFrozen(heats.HEATS) && Object.isFrozen(heats.HEATS[0]));
});

// VK-020: o limite de pilotos por bateria tem uma fonte única, business.js.
// heats.js e validators.js importam de lá; nenhum dos dois escreve o 8.
// codeOf ignora só comentários de bloco e de linha inteira: um comentário no fim de
// uma linha com o número 8 faz o teste falhar (erro para o lado seguro).
const codeOf = (file) => readFileSync(`${root}assets/js/${file}`, 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');

test('limite de 8 pilotos: fonte única em business.js, usada por heats.js e LIMITS', () => {
  assert.equal(MAX_PILOTS_PER_HEAT, 8);
  assert.equal(heats.MAX_PILOTS_PER_HEAT, MAX_PILOTS_PER_HEAT);
  assert.equal(LIMITS.pilotsMax, MAX_PILOTS_PER_HEAT);
  assert.match(codeOf('business.js'), /^export const MAX_PILOTS_PER_HEAT = 8;$/m);
  for (const file of ['heats.js', 'validators.js']) {
    const code = codeOf(file);
    assert.match(code, /^import \{[^}]*\bMAX_PILOTS_PER_HEAT\b[^}]*\} from '\.\/business\.js';$/m, `${file} não importa de business.js`);
    assert.doesNotMatch(code, /(?<![\w\\])8(?![\w])/, `${file} escreve o número 8`);
  }
});

test('o HTML mostra exatamente os dados de heats.js, um item por bateria', () => {
  const items = region.match(/<li class="heats-item">/g) ?? [];
  assert.equal(items.length, heats.HEATS.length);
  for (const { minutes, pricePerPilot } of heats.HEATS) {
    assert.match(region, new RegExp(`class="heats-minutes">${minutes}<small`));
    assert.ok(region.includes(`${pricePerPilot} por piloto`));
  }
  assert.ok(region.includes(`Até ${heats.MAX_PILOTS_PER_HEAT} pilotos por bateria.`));
});

test('o href de "Agendar" é a saída de buildWhatsAppLink com a mensagem padrão', () => {
  const cta = ctaOf(region);
  assert.ok(cta, 'link .heats-cta não encontrado na região VK-010');
  assert.equal(attr(cta, 'href'), buildWhatsAppLink(DEFAULT_WHATSAPP_MESSAGE));
  assert.equal(attr(cta, 'target'), '_blank');
  assert.equal(attr(cta, 'rel'), 'noopener noreferrer');
});

test('a região VK-010 é section#baterias com aria-labelledby apontando para o h2', () => {
  const section = region.match(/<section\b[^>]*>/)?.[0] ?? '';
  assert.equal(attr(section, 'id'), 'baterias');
  assert.match(attr(section, 'class') ?? '', /(^|\s)section(\s|$)/);
  const labelledby = attr(section, 'aria-labelledby');
  assert.ok(labelledby, 'section#baterias sem aria-labelledby');
  assert.match(region, new RegExp(`<h2\\b[^>]*\\sid="${labelledby}"[^>]*>Escolha a sua bateria</h2>`));
});

test('a região VK-010 não traz os exemplos da v3 nem outras durações ou valores', () => {
  for (const term of FORBIDDEN) assert.ok(!region.includes(term), `termo proibido: ${term}`);
  const text = region.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ');
  assert.deepEqual([...text.matchAll(/R\$\s*[\d.,]+/g)].map((m) => m[0]), ['R$ 85,00']);
  assert.deepEqual([...text.matchAll(/\b\d+\b/g)].map((m) => m[0]).filter((n) => n !== '85' && n !== '00'), ['15', '8']);
});
