// Lista fechada de URLs absolutas nas três páginas (VK-019). Toda URL externa
// precisa vir de um dado confirmado: business.js, o crédito aprovado pela
// responsável ou o schema.org do JSON-LD. Uma URL nova falha aqui até ser aprovada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADDRESS, DEFAULT_WHATSAPP_MESSAGE, INSTAGRAM } from '../../assets/js/business.js';
import { buildWhatsAppLink } from '../../assets/js/whatsapp.js';

const root = fileURLToPath(new URL('../../', import.meta.url));

const ALLOWED = new Set([
  'https://schema.org',
  `https://www.instagram.com/${INSTAGRAM.handle}/`,
  buildWhatsAppLink(),
  buildWhatsAppLink(DEFAULT_WHATSAPP_MESSAGE),
  'https://www.google.com/maps/search/?api=1&query='
    + encodeURIComponent(`${ADDRESS.street}, ${ADDRESS.district}, ${ADDRESS.city} - ${ADDRESS.state}`),
  // Crédito de desenvolvimento (aprovado pela responsável em 03/12/2026).
  'https://github.com/aline-volpatto',
  'https://portfolio-aline-volpatto.netlify.app/',
]);

for (const page of ['index.html', 'privacidade.html', '404.html']) {
  test(`${page}: só URLs absolutas da lista aprovada`, () => {
    const html = readFileSync(join(root, page), 'utf8');
    const urls = [...html.matchAll(/https?:\/\/[^\s"'<>]+/g)].map((m) => m[0].replaceAll('&amp;', '&'));
    assert.deepEqual(urls.filter((url) => !ALLOWED.has(url)), []);
  });
}
