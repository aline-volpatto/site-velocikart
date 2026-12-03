// Seção Baterias (VK-010): o href estático do CTA precisa ser exatamente a saída
// de buildWhatsAppLink(HEATS_WHATSAPP_MESSAGE), e a região não pode trazer tipos,
// durações nem valores inventados. Lê o HTML como texto, sem navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as heats from '../../assets/js/heats.js';
import { buildWhatsAppLink } from '../../assets/js/whatsapp.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const html = readFileSync(`${root}index.html`, 'utf8');
const region = html.match(/<!-- @region VK-010 heats:start -->([\s\S]*?)<!-- @region VK-010 heats:end -->/)?.[1] ?? '';

// Exemplos da v3 que não podem aparecer enquanto não houver dados confirmados.
const FORBIDDEN = [
  'Bateria individual', 'Entre amigos', 'Grand Prix', '15 MIN', 'R$',
  'Para quem quer sentir a pista', 'Grupo fechado', 'Classificação e corrida',
];
// Valores e durações em qualquer grafia ("R $", "60 reais", "15 minutos", "20 min").
const MONEY_OR_TIME = /R\s*\$|\breais\b|\d+\s*(min|minutos)\b/i;

const ctaOf = (source) => source.match(/<a\b[^>]*\bclass="[^"]*\bheats-cta\b[^"]*"[^>]*>/)?.[0] ?? '';
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

test('heats.js só exporta a mensagem do CTA', () => {
  assert.deepEqual(Object.keys(heats), ['HEATS_WHATSAPP_MESSAGE']);
  assert.equal(
    heats.HEATS_WHATSAPP_MESSAGE,
    'Olá! Quero saber os tipos, durações e valores das baterias do Velocikart.',
  );
});

test('o href do CTA em index.html é a saída de buildWhatsAppLink', () => {
  const cta = ctaOf(region);
  assert.ok(cta, 'CTA .heats-cta não encontrado na região VK-010');
  assert.equal(attr(cta, 'href'), buildWhatsAppLink(heats.HEATS_WHATSAPP_MESSAGE));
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

test('a região VK-010 não traz tipos, durações nem valores da v3', () => {
  for (const term of FORBIDDEN) assert.ok(!region.includes(term), `termo proibido: ${term}`);
  assert.doesNotMatch(region, /\bmin\b/i);
  assert.doesNotMatch(region, MONEY_OR_TIME);
});
