// Páginas secundárias (VK-014): header, seletor de tema e footer iguais aos do
// index.html, texto aprovado do aviso de privacidade, 404 enxuta e link do
// aviso no formulário. Lê os HTML como texto, sem navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromRoot } from './root-paths.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const region = (html, name) =>
  new RegExp(`<!-- @region ${name}:start -->([\\s\\S]*?)<!-- @region ${name}:end -->`).exec(html)?.[1];

// Texto visível: sem comentários, sem tags, espaços normalizados.
const textOf = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const index = read('index.html');
const SECONDARY = ['privacidade.html', '404.html'];

// O que muda no header fora do index: a página não tem as seções, então marca e
// links apontam para index.html, e nenhum link fica marcado como seção ativa.
const expectedHeader = region(index, 'VK-006 header:brand-nav')
  .replace('class="site-header__brand" href="#inicio"', 'class="site-header__brand" href="index.html"')
  .replace(' aria-current="true"', '')
  .replaceAll('class="site-header__link" href="#', 'class="site-header__link" href="index.html#')
  .replace(/<!--[\s\S]*?-->/g, '');

for (const page of SECONDARY) {
  // A 404 usa caminhos a partir da raiz (VK-017); aqui ela é comparada sem a "/"
  // inicial. tests/unit/hardening.test.mjs garante que nenhum caminho dela é relativo.
  const html = page === '404.html' ? fromRoot(read(page)) : read(page);

  test(`${page}: header igual ao do index.html, com links para index.html#secao`, () => {
    assert.equal(region(html, 'VK-006 header:brand-nav').replace(/<!--[\s\S]*?-->/g, ''), expectedHeader);
    assert.match(html, /<header class="site-header">\s*<!-- @region VK-006 header:brand-nav:start -->/);
    assert.match(html, /<li hidden><a class="site-header__link" href="index\.html#avaliacoes">Avaliações<\/a><\/li>/);
    assert.doesNotMatch(region(html, 'VK-006 header:brand-nav'), /aria-current/);
  });

  test(`${page}: seletor de tema (com theme.js) e footer iguais aos do index.html`, () => {
    assert.equal(region(html, 'VK-005 header:theme-toggle'), region(index, 'VK-005 header:theme-toggle'));
    assert.equal(region(html, 'VK-007 footer'), region(index, 'VK-007 footer'));
    const header = /<header class="site-header">([\s\S]*?)<\/header>/.exec(html)[1];
    const fixed = header.replace(/<!-- @region (VK-\d{3} [\w:-]+):start -->[\s\S]*?<!-- @region \1:end -->/g, '').trim();
    assert.equal(fixed, '<div class="flagstrip site-header__flagstrip" aria-hidden="true"></div>');
  });

  test(`${page}: scripts iguais aos do index.html (theme-init no head, nav e theme como módulos)`, () => {
    const scripts = (source) => [...source.matchAll(/<script [^>]*src="([^"]+)"[^>]*><\/script>/g)].map((m) => m[0]);
    const shared = scripts(index).filter((tag) => /theme-init|nav\.js|theme\.js/.test(tag));
    assert.deepEqual(scripts(html), shared);
  });
}

// ---------- Aviso de privacidade: texto aprovado em 03/12/2026 ----------
const privacy = region(read('privacidade.html'), 'VK-014 body');

// O texto aprovado, na ordem da página: [tag, texto].
const APPROVED = [
  ['h1', 'Aviso de privacidade'],
  ['p', 'Este aviso explica quais dados o site da Velocikart usa e como.'],
  ['h2', 'O que o site guarda'],
  ['p', 'O site não usa cookies, não tem ferramentas de estatística ou de anúncios e não guarda nenhum dado pessoal. A única informação guardada é a sua escolha entre tema claro e escuro, que fica no seu próprio navegador e não é enviada para ninguém.'],
  ['h2', 'Pedido de orçamento'],
  ['p', 'Os dados que você digita no formulário de orçamento (nome, empresa, WhatsApp, número de pilotos, data, ocasião e mensagem) não ficam guardados no site e não são enviados para nenhum servidor. Eles só saem do seu aparelho quando você escolhe "Abrir": o WhatsApp abre com a mensagem pronta, e você decide se envia.'],
  ['p', 'Quando você envia, a conversa passa a seguir as regras do WhatsApp. A Velocikart usa esses dados só para responder ao seu orçamento.'],
  ['h2', 'Links para outros serviços'],
  ['p', 'O site tem links para o WhatsApp, o Instagram e o Google Maps ("Como chegar"), e para o GitHub e o portfólio de quem desenvolveu o site. Ao abrir um desses links, você sai do site, e passam a valer as regras daquele serviço.'],
  ['h2', 'Hospedagem'],
  ['p', 'O site é hospedado na Netlify. Como em qualquer hospedagem, a Netlify pode registrar dados técnicos de acesso, como o endereço IP e o horário, para manter o site funcionando com segurança.'],
  ['h2', 'Seus direitos'],
  ['p', 'Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir para saber quais dados seus a Velocikart tem, corrigi-los ou excluí-los. Para isso, fale com a Velocikart pelo WhatsApp (47) 99722-4651.'],
  ['h2', 'Quem é responsável'],
  ['p', 'Velocikart, Av. Gov. Celso Ramos, 345, Perequê, Porto Belo/SC.'],
];

test('privacidade.html: um h1 e os seis h2 do texto aprovado, na ordem', () => {
  const headings = [...privacy.matchAll(/<(h[1-6])[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => `${m[1]}: ${textOf(m[2])}`);
  assert.deepEqual(headings, APPROVED.filter(([tag]) => tag !== 'p').map(([tag, text]) => `${tag}: ${text}`));
  assert.equal(headings.length, 7);
});

test('privacidade.html: parágrafos idênticos ao texto aprovado, sem nada a mais', () => {
  const paragraphs = [...privacy.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => textOf(m[1]));
  assert.deepEqual(paragraphs, APPROVED.filter(([tag]) => tag === 'p').map(([, text]) => text));
});

test('privacidade.html: o texto inteiro do <main> é exatamente o aprovado, na ordem (nenhum texto solto)', () => {
  assert.equal(textOf(privacy), APPROVED.map(([, text]) => text).join(' '));
});

test('privacidade.html: sem data, sem <time>, sem link e sem outro conteúdo no <main>', () => {
  const visible = textOf(privacy);
  assert.doesNotMatch(visible, /\d{1,2}\/\d{1,2}\/\d{2,4}|\b20\d{2}\b|atualizad|vigência/i);
  assert.doesNotMatch(privacy, /<time\b|<a\b|<img\b|<form\b|<script\b/);
});

// ---------- 404 ----------
test('404.html: só o h1 curto e o link "Voltar ao início" para /index.html', () => {
  const body = region(read('404.html'), 'VK-014 body');
  assert.equal(textOf(body), 'Página não encontrada Voltar ao início');
  const links = [...body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
  assert.equal(links.length, 1);
  assert.match(links[0][1], /\shref="\/index\.html"/);
  assert.doesNotMatch(links[0][1], /target=/);
});

// ---------- Formulário: link para o aviso ----------
test('index.html: o aviso do formulário leva a privacidade.html, na mesma aba', () => {
  const note = /<p class="quote-note[^"]*">([\s\S]*?)<\/p>/.exec(region(index, 'VK-012 quote'))?.[1] ?? '';
  const links = [...note.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
  assert.equal(links.length, 1);
  assert.match(links[0][1], /\shref="privacidade\.html"/);
  assert.doesNotMatch(links[0][1], /target=|rel=/);
  assert.equal(textOf(links[0][2]), 'Leia o aviso de privacidade');
});
