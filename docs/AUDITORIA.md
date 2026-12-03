# Auditoria de acessibilidade e desempenho (VK-021)

- **Data:** 03/12/2026. **Base:** `main` com as ondas 1 e 2 (`70c8ff8`) e a correção do `nav.js` desta issue.
- **Meta:** WCAG 2.2 nível AA.
- **Páginas:** `index.html`, `privacidade.html` e `404.html`.
- **Larguras:** 360, 768, 1024 e 1440 px, mais 320 px para reflow.
- **Temas:** Dark e Light.
- **Resultado:** nenhuma falha de contraste, teclado, foco, alvo, estrutura, reflow, zoom ou espaçamento de texto. Um defeito de foco foi corrigido. Um ponto de movimento (2.2.2) depende de decisão da responsável. Um ponto de desempenho fica registrado para a VK-017/VK-018.

## 1. Metodologia

Tudo foi medido no Chrome headless, pelo harness do projeto (`tests/e2e/browser.mjs`, Chrome DevTools Protocol). Não foi instalada nenhuma ferramenta e não houve acesso à rede. As medições viram testes, que rodam em todo `npm run e2e`:

| Arquivo | O que mede |
|---|---|
| `tests/e2e/audit-lib.mjs` | Funções executadas dentro da página: contraste WCAG (luminância relativa), fundo efetivo (composição dos fundos até o primeiro opaco), anel de foco, alvos, títulos, rolagem horizontal e conteúdo cortado. |
| `tests/e2e/auditoria.test.mjs` | 3 páginas × 4 larguras × 2 temas: contraste de todo texto visível e dos placeholders, percurso completo de Tab, foco visível e não encoberto, alvos e rolagem horizontal. Também os estados (menu aberto, hover, seletor de tema, erro, modal, sucesso), a estrutura pela árvore de acessibilidade do Chrome, reflow a 320 px, zoom, espaçamento de texto e reduced-motion. |
| `tests/e2e/menu.test.mjs` | Foco ao cruzar o breakpoint e menu igual nas três páginas (renderizado). |
| `tests/unit/menu-parity.test.mjs` | Menu igual nas três páginas (HTML). |
| `tests/unit/movimento.test.mjs` | Frequência e variação de brilho da bandeira (2.3.1). |
| `tests/e2e/desempenho.test.mjs` | Peso, requisições, bloqueio de renderização, FCP/LCP/CLS e CPU da bandeira. |

Os números brutos ficam em `tests/e2e/__output__/auditoria.json` e `desempenho.json`. A pasta é ignorada pelo Git e é regenerada a cada `npm run e2e`.

Como cada critério foi verificado:
- **Teclado (2.1.1, 2.1.2, 2.4.3):**
  - O teste aperta Tab de verdade (`Input.dispatchKeyEvent`) do início ao fim da página.
  - A lista de elementos alcançados tem de ser igual à lista de focáveis visíveis, na ordem do documento.
  - O percurso volta ao início, sem armadilha. Shift+Tab percorre a mesma lista ao contrário.
  - O modal prende o foco de propósito: o Tab circula só entre "Abrir" e "Voltar".
- **Foco visível (2.4.7, 1.4.11) e não encoberto (2.4.11):** em cada parada do Tab, o teste confere:
  - `:focus-visible` ativo, contorno sólido de pelo menos 2px;
  - contraste do contorno de pelo menos 3:1 contra o fundo em volta do elemento;
  - o elemento dentro da janela;
  - nenhum outro elemento por cima do centro do elemento (`elementFromPoint`, no primeiro trecho de um link que quebra linha).
- **Contraste (1.4.3, 1.4.11):**
  - Texto: todo nó de texto visível, com mínimo de 4,5:1, ou 3:1 para texto grande (pelo menos 24px, ou 18,66px em negrito). Os placeholders também entram.
  - Componentes: bordas de campos, botões e resumo de erro, preenchimento do botão ativo, borda do sucesso e ícones, com mínimo de 3:1.
  - Hover: forçado com `CSS.forcePseudoState`, depois do fim da transição de cor.
- **Alvos (2.5.8):** caixa de pelo menos 24×24 em todo focável. Ficam fora o skip link e os links dentro de frase, que a própria regra excetua.
- **Estrutura (1.3.1, 2.4.2, 2.4.6, 3.1.1, 4.1.2):**
  - `lang` e `<title>`;
  - um único h1, que é o primeiro título, sem nível pulado;
  - landmarks pela árvore de acessibilidade: exatamente um banner, um navigation, um main e um contentinfo;
  - nenhum botão, link, campo, nav ou grupo sem nome acessível.
- **Formulário (1.3.5, 3.3.1, 3.3.2):** todo campo tem `<label>`. O nome usa `autocomplete="name"` e o WhatsApp, `autocomplete="tel"`. Depois de um envio com erro, cada campo inválido tem `aria-describedby` apontando para a sua mensagem visível ("✕ Erro: …").
- **Reflow (1.4.10):** a 320 px, sem rolagem horizontal, com o menu fechado e aberto.
- **Zoom (1.4.4):**
  - Só texto: fonte padrão do navegador em 32px, ou seja, 200%. Os tamanhos em rem acompanham e o h1 vai a 80px.
  - Página inteira: 200% numa tela de 1280px equivale a 640px CSS com DPR 2.
  - Nos dois casos, sem rolagem horizontal e sem conteúdo cortado em elementos com `overflow: hidden`.
- **Espaçamento de texto (1.4.12):**
  - Valores aplicados em todo elemento, pelo CSSOM: altura de linha 1,5; letras 0,12em; palavras 0,16em; parágrafos com 2em de margem. Não se usa `<style>`, que a CSP da VK-017 bloquearia.
  - O teste confere que o espaçamento foi mesmo aplicado.
  - Resultado esperado: nada cortado, nenhum focável some e o texto do hero continua dentro do hero.
- **Movimento (2.3.1, 2.2.2, 2.3.3):**
  - Frequência da onda tirada da própria fórmula de `flag.js`.
  - Com `prefers-reduced-motion: reduce`, a bandeira fica `static`, o spinner não gira e as transições ficam zeradas.

Limites da medição:
- O leitor de tela real não foi testado (ver o roteiro na seção 4).
- O modo de alto contraste do Windows (`forced-colors`) não entrou nesta auditoria.
- O fundo efetivo considera só `background-color` (do elemento, dos ancestrais e, num modal aberto, do véu `::backdrop` sobre a página). `box-shadow` e `background-image` não entram. Exemplo: a faixa amarela do h1 no Light é um `box-shadow inset`, então o texto dele é medido contra o branco. Ali o texto é preto, com 21:1 sobre o branco e 11:1 sobre o amarelo.
- O fundo atrás do texto do hero ignora a bandeira do canvas. Ela tem no máximo 10% de opacidade no Dark e 8% no Light, e a cor dela é a do próprio texto. No pior caso, o texto secundário fica com 8,30:1 no Dark (#B3B3B3 sobre #1A1A1A) e 7,09:1 no Light (#4D4D4D sobre #EBEBEB). Isso está acima de 4,5:1.

## 2. Achados

Severidade:
- **alta:** impede o uso;
- **média:** descumpre um critério A/AA, com contorno possível;
- **baixa:** atende, mas pode melhorar;
- **info:** registro, sem violação.

| ID | Critério | Severidade | Página / estado | Evidência medida | Status |
|---|---|---|---|---|---|
| A-01 | 2.4.3 Ordem do foco, 2.4.7 Foco visível | média | 3 páginas, ao estreitar a janela de ≥ 1024 px para < 1024 px com o foco num link do menu | O foco ia para o `<body>`: `tests/e2e/menu.test.mjs` falhou nas 3 páginas antes da correção ("foco foi para site-body"). | **corrigido** (`nav.js`: o foco vai para o botão Menu, com `:focus-visible`). Como o Chrome às vezes tira o foco do link antes do evento da media query, o `nav.js` lembra o último link do menu com foco até o foco ir para outro lugar, um destino ser escolhido ou haver um clique. No sentido inverso (alargando a janela com o foco no botão Menu, que some no desktop), o foco vai para o primeiro link visível do menu. Testes em `menu.test.mjs`: 12 casos. O caso inverso falhou nas 3 páginas antes da correção. |
| A-02 | 2.2.2 Pausar, parar, ocultar (nível A) | média | `index.html`, hero, sem reduced-motion | A bandeira começa sozinha, anima sem limite de tempo (mais de 5 s) junto com outro conteúdo e não tem controle de pausa. Atenuantes já existentes: ela para com `prefers-reduced-motion`, pausa fora da tela e com a aba oculta, e é decorativa, com 8% a 10% de opacidade. A WCAG não isenta animação decorativa. | **aceito pela responsável** (opção C, ver 2.1) |
| A-03 | 2.3.1 Três flashes | info | hero | Ciclo da onda de 2,86 s (0,35 Hz). A opacidade de um quadrado muda no máximo 0,12 ponto percentual por quadro. Nada pisca. | aceito (teste em `movimento.test.mjs`) |
| A-04 | 1.4.11 Contraste não textual | info | modal aberto | Medido contra o véu (`::backdrop`) composto sobre a página. Superfície × véu: 1,27:1 no Dark (#1F1F1F sobre #000000) e 1,83:1 no Light (#FFFFFF sobre #BFBFBF). Borda (`--color-border`) × véu: 1,66:1 no Dark (#333333 sobre #000000) e 1,30:1 no Light (#D9D9D9 sobre #BFBFBF). O modal não é um controle: ele é identificado pelo título, pelo véu e pelo foco preso. Os controles dele passam: "Voltar" com borda de 4,77:1 (Dark) e 5,33:1 (Light); "Abrir" com 11:1. | aceito (o critério não exige contorno em recipiente) |
| A-05 | 2.5.8 Tamanho do alvo | info | `index.html`, aviso do formulário | O link "Leia o aviso de privacidade" tem 18 px de altura. | aceito (exceção "em linha" do 2.5.8) |
| A-06 | 1.4.11 | info | seletor de tema, Light | O botão ativo tem preenchimento amarelo de 1,91:1 sobre branco, mas o contorno preto dá 21:1. Ícone inativo: 8,45:1. | aceito (já atende) |
| A-07 | 2.4.11 Foco não encoberto | info | todas | O header não é fixo (`position: relative`), então não encobre o foco ao rolar. O painel do menu fecha quando o foco sai dele. Nenhuma parada de Tab saiu encoberta nas 24 combinações. | aceito |
| A-08 | 2.5.3 Rótulo no nome | info | footer | O nome acessível do link de WhatsApp é "WhatsApp (47) 99722-4651 (abre em nova aba)", e o texto visível é "(47) 99722-4651". O nome contém o texto visível, então atende. A boa prática é o nome começar pelo texto visível. | aceito |
| A-09 | 2.4.1 Ignorar blocos | info | todas | O skip link leva a `<main id="conteudo">`, que não tem `tabindex="-1"`. O Chrome atual move o ponto de partida do Tab (medido em `header.test.mjs`). No Safari com VoiceOver, conferir no roteiro (passo 2). O `<main>` é markup fixo da VK-004, fora das regiões desta issue. | aceito, a confirmar no VoiceOver |
| P-01 | Desempenho | baixa | `privacidade.html` e `404.html` | As duas páginas carregam 7 CSS de componentes que não usam: hero, track, heats, snack, quote-form, modal e reviews. São 16,4 KB sem compressão e 7 pedidos que bloqueiam a renderização. | registrado para a VK-017/VK-018 (os arquivos são da VK-017; sem mudança visual) |
| P-02 | Desempenho | info | todas | 15 CSS separados bloqueiam a renderização (decisão de arquitetura: sem build, um CSS por componente). Medido localmente, o FCP fica entre 24 e 44 ms. Na Netlify, com HTTP/2 e compressão, o impacto esperado é pequeno. | aceito; medir em campo na VK-018 |
| X-01 | (manutenção) | — | `assets/js/form.js` | O comentário chamava o limite de pilotos de "provisório". | **corrigido**: "Limite de pilotos: LIMITS.pilotsMax (fonte única em business.js)". |

Itens sem achado:
- **Contraste de texto:** passou em todas as 24 combinações.
  - Menor razão: 10,02:1 no Dark e 8,45:1 no Light.
  - Pior caso: o texto secundário (#B3B3B3 sobre preto e #4D4D4D sobre branco).
- **Foco:** o anel passou em todas as paradas.
  - Menor razão: 11:1 (amarelo sobre preto, no Dark e no footer). No Light, o anel preto sobre branco dá 21:1.
- **Alvos:** todos com pelo menos 24×24, fora a exceção A-05.
- **Estados:**

  | Estado | Dark | Light |
  |---|---|---|
  | Texto de erro e resumo | 21:1 | 21:1 |
  | Borda tracejada do campo inválido | 21:1 | 21:1 |
  | Borda dos campos | 6,08:1 | 5,33:1 |
  | Sucesso (texto / borda) | 18,42:1 / 11:1 | 19,26:1 / 21:1 |
  | Hover: botão primário | 21:1 | 11:1 |
  | Hover: botão Empresas | borda de 21:1 | borda de 21:1 |
  | Hover: links do menu | 21:1 | 21:1 |
  | Hover: link do footer | 11:1 | 11:1 |
  | Menu aberto (links / borda do botão) | 10,02:1 / 6,08:1 | 8,45:1 / 5,33:1 |
  | Destaque do h1 | amarelo sobre preto, 11:1 | texto preto sobre branco, 21:1; faixa amarela decorativa |

- **Estrutura:**
  - `lang="pt-BR"` e `<title>` próprio nas três páginas;
  - um h1 por página, sem nível pulado: h1 → h2;
  - 1 banner, 1 navigation, 1 main e 1 contentinfo;
  - nenhum controle sem nome acessível.
- **Formulário:** rótulos em todos os campos; `autocomplete` `name`, `organization` e `tel`; `aria-describedby` ligando cada campo à sua mensagem de erro.
- **Reflow, zoom e espaçamento:** sem rolagem horizontal a 320 px, com o menu fechado e aberto. Sem perda com texto a 200%, zoom de página a 200% e espaçamento da 1.4.12.

### 2.1 Decisão da responsável: A-02 (bandeira animada, 2.2.2)

| Opção | O que muda | Prós | Contras |
|---|---|---|---|
| **A. Parar sozinha depois de 5 s** e ficar no quadro estático | Só o tempo da animação. O layout não muda. | Atende ao 2.2.2 sem botão novo. Também economiza CPU. | Muda o comportamento aprovado ("bandeira ondulando" contínua). |
| B. Botão "Pausar animação" no hero | Elemento visual novo no hero | Mantém a animação contínua para quem quer | Muda o visual aprovado da v3 e acrescenta um controle |
| C. Manter como está | Nada | Visual e comportamento da v3 intactos | Fica fora do 2.2.2 (nível A) para quem não ativou "reduzir movimento" no sistema |

Recomendação técnica: **A**.

**Decisão da responsável (03/12/2026): manter a animação como está. Quem não quiser movimento ativa "reduzir movimento" no próprio sistema, e a bandeira para. Opção **C**. O site fica fora do 2.2.2 (nível A) para quem não ativou "reduzir movimento": risco aceito e registrado.

## 3. Desempenho

Medido com CDP no servidor de teste local (127.0.0.1, sem cache, sem compressão), numa janela de 1440×900. O tamanho com gzip foi calculado no Node, para estimar o que a Netlify entrega comprimido. São números de laboratório: servem para comparar com o orçamento e entre versões.

| Página | Requisições | Total | Com gzip (estim.) | Fontes | Imagens | CSS | JS | FCP | LCP | CLS |
|---|---|---|---|---|---|---|---|---|---|---|
| `index.html` | 33 | 157,3 KB | 84,7 KB | 4 · 39,3 KB | 2 · 6,1 KB (+ favicon 1,6 KB) | 15 · 47,0 KB | 9 · 41,6 KB | 44 ms | 44 ms (h1 do hero) | 0,033 |
| `privacidade.html` | 26 | 117,1 KB | 69,7 KB | 4 · 39,3 KB | 2 · 6,1 KB | 15 · 47,0 KB | 3 · 12,4 KB | 24 ms | 24 ms (texto) | 0 |
| `404.html` | 26 | 114,6 KB | 68,8 KB | 4 · 39,3 KB | 2 · 6,1 KB | 15 · 47,0 KB | 3 · 12,4 KB | 32 ms | 32 ms (h1) | 0,001 |

- **Terceiros:** nenhuma requisição para fora da origem.
- **Bloqueiam a renderização:** só `theme-init.js` (o anti-flash, síncrono de propósito) e os 15 CSS. Os scripts de comportamento são módulos e não bloqueiam.
- **Fontes:**
  - Goldman 700 (11,6 KB), com preload;
  - Rajdhani 500, 600 e 700 (9,0, 9,4 e 9,3 KB), com `font-display: swap`.
- **Imagens:**
  - `logo-40.png` (2,4 KB) e `logo-54.png` (3,7 KB, `loading="lazy"`);
  - favicon de 1,6 KB.
- **Orçamento** (`tests/e2e/desempenho.test.mjs`): todas as páginas cumprem.

  | Item | Orçamento |
  |---|---|
  | Total | ≤ 250 KB |
  | Total com gzip | ≤ 150 KB |
  | Requisições | ≤ 40 (teto de regressão; o index usa 33) |
  | Fontes | ≤ 100 KB |
  | Imagens | ≤ 60 KB |
  | FCP local | ≤ 1 s |
  | CLS | ≤ 0,1 |
  | CPU da bandeira | sem teto absoluto (a medida varia com a carga da máquina); o teste exige que a bandeira parada e a pausada gastem menos que a animada |

- **Bandeira animada:** canvas de 713×380 px (DPR 1), medida em janelas de 3 s.

  | CPU | Animando | Fora da tela (pausada) | Reduced-motion (parada) |
  |---|---|---|---|
  | Normal | 60 fps · 7,2% a 25,2% de um núcleo (script 0,5% a 1,5%) | 0,9% a 2,3% | 1,5% a 2,4% |
  | Limitada 4× (a métrica não reflete a limitação de CPU; não usar como estimativa de celular) | 60 fps · 19,8% a 22,4% | 0,6% a 0,7% | 0,7% a 0,9% |

  Faixas de quatro execuções do `npm run e2e`. A medida varia com a carga da máquina; por isso o teste não usa teto absoluto, só a comparação entre animada, pausada e parada. Quase todo o custo é pintura do canvas, não JavaScript. Com a bandeira pausada (fora da tela) ou parada (reduced-motion), o custo cai para perto de zero. A opção A da seção 2.1 (parar depois de 5 s) também eliminaria esse custo contínuo.

## 4. Roteiro de 5 minutos com VoiceOver

Use o Safari, com o preview local aberto (`sh scripts/preview.sh`, depois `http://127.0.0.1:8080/`). As falas abaixo são as esperadas em português. A ordem das palavras pode variar com a versão do macOS e do iOS.

### No Mac

Atalhos:
- **Cmd+F5:** liga e desliga o VoiceOver.
- **VO** = Control+Option.
- **VO+→ / VO+←:** próximo e anterior.
- **VO+Espaço:** ativa.
- **VO+U:** rotor (Landmarks, Títulos, Links). Troque de lista com ← e →.
- **Tab:** próximo controle.
- **Control:** cala a fala.
- **VO+Home / VO+End:** início e fim da página. Em teclado sem essas teclas, use **VO+Fn+←** e **VO+Fn+→**.

| # | Passo | O que deve ser anunciado |
|---|---|---|
| 1 | Recarregue a página e aperte **Tab** uma vez | "Pular para o conteúdo, link". O link aparece em amarelo no canto. |
| 2 | **VO+Espaço** no skip link e depois **VO+→** | A leitura continua no conteúdo principal ("Kart indoor · Porto Belo"…). Se voltar ao topo, anote: é o achado A-09. |
| 3 | Volte ao topo (**VO+Home** ou **VO+Fn+←**) e abra **VO+U** › Landmarks | Quatro pontos fixos: o cabeçalho ("banner"), "Principal, navegação", o conteúdo principal ("principal") e o rodapé ("informações de conteúdo" ou "rodapé"), além das regiões das seções ("Uma pista, coberta", "Escolha a sua bateria"…). Os nomes variam com a versão do macOS: aceite variações, desde que os quatro apareçam uma vez cada. |
| 4 | **Tab** pelo header | "Velocikart — página inicial, link"; "Início, atual, link" (o item da seção atual); depois "Pista", "Baterias", "Lanchonete" e "Empresas". "Avaliações" não aparece. |
| 5 | Seletor de tema: **Tab** até a lua e **VO+Espaço** no sol | "Tema, grupo"; "Modo escuro, botão de alternância, selecionado" (ou "não selecionado"). Ao ativar o sol: "Modo claro, selecionado", e a página fica clara. |
| 6 | Com a janela larga, **Tab** até "Pista". Arraste a borda da janela até o botão **Menu** aparecer. Depois, com o foco no botão, alargue a janela de novo | Ao estreitar, o VoiceOver deve dizer "Menu, botão, recolhido". **VO+Espaço** abre ("expandido"); **Esc** fecha e o foco volta ao botão. Ao alargar, o botão some e o foco vai para "Início, link". Em nenhum momento o VoiceOver deve ficar mudo ou voltar ao topo da página. |
| 7 | **VO+U** › Títulos | Um só "Acelere na pista indoor, título nível 1", depois os títulos de nível 2. |
| 8 | Formulário: **Tab** até "Pedir orçamento" e ative sem preencher nada | O alerta é lido: "Erro: confira 3 campos." e a lista. O foco vai para "Nome, campo de texto, obrigatório, inválido", seguido de "Erro: Informe seu nome.". |
| 9 | Preencha Nome, WhatsApp e Pilotos e envie | "Vamos para o WhatsApp?, diálogo"; "Sua mensagem já vai pronta."; foco em "Abrir o WhatsApp em nova aba, link". O **Tab** só alterna entre "Abrir" e "Voltar". **Esc** fecha e volta a "Pedir orçamento, botão". |
| 10 | Vá ao fim da página (**VO+End** ou **VO+Fn+→**) | Footer: endereço; "WhatsApp (47) 99722-4651 (abre em nova aba), link"; "Instagram @velocikart.racing (abre em nova aba), link"; "Como chegar (Google Maps, abre em nova aba), link"; "Aviso de privacidade, link"; "GitHub de Aline Volpatto (abre em nova aba), link"; "Portfólio de Aline Volpatto (abre em nova aba), link". |

### No iPhone (opcional)

Atalhos:
- **Ajustes › Acessibilidade › VoiceOver:** liga o VoiceOver. O atalho de três cliques no botão lateral fica em Ajustes › Acessibilidade › Atalho de Acessibilidade.
- **Deslizar para a direita / esquerda:** próximo e anterior.
- **Toque duplo:** ativa.
- **Girar dois dedos:** rotor (Títulos, Pontos de referência, Links). Depois, deslize para cima ou para baixo.

Repita os passos 1, 3, 4, 5, 6 (o botão Menu já aparece no celular), 8, 9 e 10. No passo 8, confira que o teclado não cobre a mensagem de erro do campo focado.

**No iPad (opcional):** com o VoiceOver ligado, foque um link do menu com o iPad deitado. Gire para em pé, quando o botão Menu aparece, e depois de volta. O foco deve ir para "Menu, botão" e, na volta, para "Início, link", sem o VoiceOver voltar ao topo. Anote na linha "iPad girado" da tabela abaixo.

### Onde anotar problemas

Comente na issue **#36** ou preencha a tabela abaixo. Para cada problema: o passo, o aparelho (Mac, iPhone ou iPad), o que foi anunciado e o que você esperava.

| Passo | Aparelho | Anunciado | Esperado | Observação |
|---|---|---|---|---|
| iPad girado | iPad | | Em pé: "Menu, botão"; deitado: "Início, link" | |
| | | | | |
