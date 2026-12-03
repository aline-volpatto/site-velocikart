# Velocikart — Planejamento técnico (Fase 0 e Fase 1)

**Data:** 02/12/2026 · **Autor:** Claude Code (Tech Lead) · **Status:** aguardando aprovação expressa da responsável.
Este documento consolida o diagnóstico e o backlog. Não substitui `docs/TECHNICAL_SPEC.md`, `docs/SECURITY_MODEL.md` nem `DESIGN_SYSTEM.md`: ele aponta para eles.

---

## 1. Diagnóstico técnico

### 1.1 Inventário do repositório (lido em 02/12/2026)

| Item | Situação |
|---|---|
| `CLAUDE.md`, `README.md`, `PROJECT_STATUS.md` | Presentes e lidos |
| `docs/` (7 documentos) | Presentes e lidos |
| **`.claude/agents/`** | **Ausente.** O README diz que deveria existir. |
| **`.claude/settings.json`** | **Ausente.** O sandbox conservador descrito em `SECURITY_MODEL.md` §3 não está ativo. |
| `DESIGN_SYSTEM.md` (raiz) | Tokens aprovados na proposta v3 |
| `brand/velocikart-logo-oficial.pdf` | **Logo vetorial original** (CorelDRAW 2022), base para extrair as cores |
| `assets/velocikart-logo-reference.png` | Preview raster (1790×1682), mesma proporção do PDF |
| `propostas/proposta-temas.html` (+ png) | **Proposta visual v3 aprovada**: Dark e Light lado a lado |
| `propostas/comparacao-*.html/png` | Comparações de fontes que levaram à escolha de Goldman e Rajdhani |
| Código-fonte, `package.json`, lockfiles, testes, CI, deploy | **Nenhum.** Projeto greenfield. |
| Git | **Não é repositório git.** Sem remoto. |

### 1.2 Ferramentas já disponíveis na máquina (nenhuma instalação feita)

| Ferramenta | Versão | Uso possível |
|---|---|---|
| git | 2.56.1 | Versionamento local |
| gh | 2.106.0 (já autenticado no GitHub) | Issues e PRs, **somente com autorização** |
| node / npm | 26.13.1 / 11.20.0 | `node --test` (test runner nativo) e `WebSocket` nativo para controlar o Chrome |
| python3 | 3.13.18 | `python3 -m http.server` para o preview local, sem instalar nada |
| Google Chrome | instalado | Testes end-to-end headless e screenshots reais |
| gitleaks | em `~/.local/bin` | Varredura de segredos antes de cada PR |
| sips (macOS) | nativo | Rasterizar o logo a partir do PDF vetorial |
| Claude Code | 2.1.334 | Suporta `blockWritesOutsideWorkingDirectories` (≥ 2.1.314) |
| pdftocairo / inkscape / mutool | ausentes | Não necessários (ver VK-003) |

### 1.3 Conflitos entre documentos e decisões já tomadas

| # | Conflito | Resolução proposta |
|---|---|---|
| C1 | `CLAUDE.md` e `docs/BRAND…` usam o amarelo **#FDAB00**, tirado do PNG; os próprios documentos pedem confirmação no arquivo vetorial. | O PDF vetorial tem `0.9922 0.6706 0.0039` em DeviceRGB, e a paleta do `.cdr` traz `R253 G171 B1`. **Valor oficial: #FDAB01.** Proposta: corrigir a referência nos dois documentos em VK-001, com a sua autorização. |
| C2 | `docs/BRAND…` §5 sugere, no Light, botão de ação preto com texto branco. | A proposta aprovada usa **botão amarelo, texto preto e contorno preto** nos dois temas. Prevalece a proposta aprovada, conforme `CLAUDE.md` > Marca. |
| C3 | Em aberto: “liberar um vermelho para erros?”. | `docs/BRAND…` §2 proíbe vermelho. **Decisão: sem vermelho.** Os estados usam ícone, texto e borda tracejada, como na proposta v3. |
| C4 | Duas fontes de design system: `DESIGN_SYSTEM.md` (raiz) e `docs/BRAND_AND_DESIGN_SYSTEM.md`. | Sem fundir nem duplicar: a **raiz guarda os valores aprovados** e `docs/BRAND…` guarda as regras de governança. Em VK-001, entra uma linha de referência cruzada em cada um. |
| C5 | `TECHNICAL_SPEC` §2 lista contatos, horários, reservas e endereço como “não confirmados”. | Endereço e telefone vêm do **outdoor oficial** (`.cdr`), material da empresa. Horário e Instagram vieram da web e **precisam da sua confirmação**. Reservas: você informou que a empresa não trabalha com reservas, e o CTA é o agendamento pelo WhatsApp (confirmar). |
| C6 | `TECHNICAL_SPEC` §9 proíbe avaliações, preços e horários inventados. | A seção de avaliações **só vai ao ar com avaliações reais** escolhidas por vocês. Os dados da pista (410 m, 15 karts) só entram se confirmados. Os cards de exemplo da proposta não vão para produção. |
| C7 | `CLAUDE.md` manda acionar agentes especializados. | Os agentes não existem no ambiente. **Sem `.claude/agents/`, não consigo acionar QA e Security independentes**, o que é obrigatório antes de cada PR. Nesta etapa, cobri cada papel no próprio relatório (seções 2 a 7). |

### 1.4 Avaliação técnica
- Escopo real: **one-page institucional** com 6 seções, formulário sem servidor, 2 temas e uma animação em canvas. Não precisa de backend, banco, CMS nem autenticação (`TECHNICAL_SPEC` §6).
- Não há stack a preservar. Pelo critério de “alternativas nativas” e “não instalar”, a escolha mais simples, segura e rápida é HTML, CSS e JavaScript nativos, **sem build e sem dependências**.
- A meta de 24 horas cabe no escopo técnico. O gargalo real são **as aprovações por issue e o conteúdo de negócio pendente** (seção 10).

---

## 2. Arquitetura recomendada

**Site estático, sem build, zero dependências de runtime.**

```
velocikart-site/
├── index.html              # one-page: header, hero, pista, baterias, lanchonete, empresas, avaliações, footer
├── privacidade.html        # aviso de privacidade (texto aprovado pela empresa)
├── 404.html
├── robots.txt / sitemap.xml   # sitemap só depois do domínio definido
├── assets/
│   ├── css/  variables.css · base.css · layout.css · components.css   (via @layer)
│   ├── js/   theme.js · nav.js · flag.js · form.js · whatsapp.js · validators.js   (ES modules)
│   ├── fonts/  goldman-700.woff2 · rajdhani-500/600/700.woff2   (OFL, auto-hospedadas)
│   └── img/  logo (PNG/WebP 1x/2x a partir do PDF vetorial), favicons, og-image
├── tests/
│   ├── unit/   *.test.js            (node --test)
│   └── e2e/    cdp.js + *.e2e.js    (Chrome headless via DevTools Protocol, WebSocket nativo do Node)
├── docs/excalidraw/*.excalidraw     (diagramas editáveis exigidos nos PRs)
└── scripts/  contrast-check.mjs · preview.sh
```

Decisões:
- **Script anti-flash inline e bloqueante no `<head>`** (≈ 10 linhas): lê `localStorage['velocikart-theme']` e, se não houver valor, usa `prefers-color-scheme`. Aplica `data-theme` e `color-scheme` antes da primeira pintura. A CSP o libera por hash.
- **Tokens:** a marca em `:root`; os semânticos em `[data-theme="dark"]` e `[data-theme="light"]`, com os valores exatos de `DESIGN_SYSTEM.md` §3. Nenhum HEX fora de `variables.css`.
- **WhatsApp:** uma única fonte para o número (`whatsapp.js`) e funções puras para montar mensagens, testadas. Os links continuam funcionando sem JS.
- **Formulário de orçamento:** sem servidor. Valida no cliente, monta a mensagem e mostra o modal “Vamos para o WhatsApp?”. Só o clique da pessoa abre o `wa.me`. Nenhum dado é guardado nem enviado a terceiros pelo site.
- **Avaliações:** curadoria manual de avaliações reais. Puxar automaticamente pela API do Google Places exigiria chave e servidor (fora do escopo e um risco de segredo exposto).
- **Mapa:** link para o Google Maps, sem embed (sem script de terceiros nem cookies).
- **Sem Google Fonts por CDN:** as fontes ficam no próprio site.
- **Hospedagem:** qualquer host estático. Deploy, domínio e DNS ficam fora deste ciclo e são decisão sua.

---

## 3. Requisitos

### 3.1 Funcionais (confirmados por você nesta conversa)
| ID | Requisito |
|---|---|
| RF-01 | One-page com menu: Início, Pista, Baterias, Lanchonete, Empresas, Avaliações. Sem “Eventos”. |
| RF-02 | Header com logo oficial, menu, seletor de tema e faixa quadriculada amarela **parada**. |
| RF-03 | Hero com bandeira quadriculada **ondulando só na metade direita**, CTA “Agendar” para o WhatsApp e horário. |
| RF-04 | Seção “A pista”: **uma** pista coberta. |
| RF-05 | Baterias em lista, cada uma com “Agendar →” abrindo o WhatsApp com mensagem pronta. |
| RF-06 | Lanchonete: pastéis e bebidas. |
| RF-07 | Formulário de orçamento para empresas e grupos (nome, empresa, WhatsApp, pilotos, data, ocasião, mensagem) com envio pelo WhatsApp. |
| RF-08 | Avaliações: nota, total, botão “Avalie no Google” e avaliações reais. |
| RF-09 | Footer com endereço, horário, WhatsApp e Instagram. |
| RF-10 | Dark e Light completos, com seletor no header, persistência, preferência do sistema na 1ª visita e sem flash. |

### 3.2 Não funcionais
WCAG 2.2 AA · mobile-first (360 / 768 / 1024 / 1440 px) · `prefers-reduced-motion` respeitado · LCP < 2,5 s e peso inicial < 300 KB sem fotos · SEO técnico · zero segredos · zero scripts de terceiros.

### 3.3 Conteúdo — status
| Dado | Valor | Origem | Status |
|---|---|---|---|
| Endereço | Av. Gov. Celso Ramos, 345 · Perequê · Porto Belo/SC | Outdoor oficial (.cdr) | ✅ material oficial |
| WhatsApp | (47) 99722-4651 | Outdoor oficial + Facebook | ✅ material oficial |
| Horário | Qua–dom 15h–21h; seg e ter fechado | Instagram e Buser (web) | ⚠️ confirmar |
| Instagram | @velocikartoficial × @velocikart.racing | Outdoor × web | ⚠️ escolher |
| Reservas | Não trabalha; agendamento pelo WhatsApp | Você (“acredito”) | ⚠️ confirmar |
| Pista | 410 m, 15 karts | Página antiga da prefeitura | ⚠️ confirmar ou omitir |
| Baterias | Tipos, durações, valores | — | ❌ falta |
| Lanchonete | Pastéis e bebidas | Você | ✅ |
| Avaliações | 4,4 / 384 + textos reais + link de avaliação | Buser (agregado) | ❌ faltam textos e link |
| Fotos e vídeos | Vídeos de segurança em Downloads (uso no site?) | — | ❌ direito de uso a confirmar |
| Aviso de privacidade | Texto | — | ❌ falta (necessário por causa do formulário) |
| Domínio | — | — | ❌ pesquisa depende de autorização |

---

## 4. Backlog sequenciado

Todas as issues têm **1 PR com no máximo 5 commits**, branch `feature/VK-XXX-slug`, Conventional Commits, preview local, validação sua antes do PR e revisão de QA e Security. O modelo completo (`docs/ISSUE_TEMPLATE.md`) será preenchido no plano específico de cada issue, apresentado antes de começar.

### Épico A — Fundação

**VK-001 · Fundação do repositório**
- Objetivo: repositório pronto para o ciclo de issues.
- Escopo: `git init`, `.gitignore`, `.editorconfig`, estrutura de pastas, `scripts/preview.sh` (`python3 -m http.server 8080 --bind 127.0.0.1`), `index.html` mínimo, correções C1 e C4 nos docs, e o diagrama Excalidraw da arquitetura.
- Fora do escopo: qualquer UI.
- Aceite: preview abre em `http://127.0.0.1:8080`; `.gitignore` cobre `.env*`, `.DS_Store` e `node_modules`; gitleaks limpo; amarelo #FDAB01 consistente em todos os docs.
- Testes: smoke do preview com `curl` local e gitleaks.
- Commits previstos: 3.

**VK-002 · Infraestrutura de testes, zero dependências**
- Objetivo: rodar unitários e e2e sem instalar nada.
- Escopo: `node --test` para unitários; harness e2e que abre o Chrome headless via DevTools Protocol com o `WebSocket` nativo do Node; `scripts/contrast-check.mjs`, que mede todos os pares de tokens; scripts em `package.json`, **sem dependências**.
- Aceite: `npm test` e `npm run e2e` rodam; o e2e de exemplo abre a página e lê o DOM; o contraste reprova pares abaixo de 4,5:1 (texto) e 3:1 (UI).
- Testes: testes do próprio harness.
- Commits previstos: 3.
- Alternativa: `@playwright/test` usando o Chrome instalado, **somente se você autorizar** (seção 8).
- **Como foi entregue (02/12/2026, issue #3):** o harness usa `--remote-debugging-pipe` em vez de WebSocket: mais simples e sem abrir porta de depuração. Também entraram o servidor estático de teste (só 127.0.0.1, sem arquivos ocultos) e `scripts/excalidraw-to-png.mjs`. 5 commits.

**VK-003 · Logo e ativos da marca para web**
- Objetivo: logo nítido em todas as telas, sem alteração.
- Escopo: rasterizar o PDF vetorial com `sips` em PNG/WebP 1x e 2x (40 px e 54 px de altura); favicon 32/180/512 e og-image 1200×630 sobre o fundo da marca, sem recortar o logo.
- Aceite: proporção 1,064:1 preservada (teste automatizado lê as dimensões); nenhuma alteração de cor.
- Commits previstos: 2.
- Opcional: extrair os paths do PDF para SVG com um script próprio, mantendo os vetores originais. Só faço se você preferir SVG.
- **Como foi entregue (02/12/2026, issue #5):** a rasterização usa JXA (`osascript -l JavaScript` com AppKit) no lugar do `sips`, que no sandbox falha ao gravar o temporário em `/var/folders/…/T`. Saem só PNG 1x/2x (sem WebP), mais favicon 32, apple-touch-icon 180, ícones 192/512 e og-image. O fundo dos ícones e da og-image é preto, por decisão da responsável no preview (03/12/2026); o plano falava em "fundo da marca" sem definir a cor. SVG não feito (opcional). 5 commits.

**VK-004 · Tokens, base e tipografia** — *depende da autorização das fontes*
- Escopo: `variables.css` (exatamente `DESIGN_SYSTEM.md` §3), reset, `@font-face` de Goldman 700 e Rajdhani 500/600/700 (woff2, `font-display: swap`, preload só da Goldman), escala tipográfica e espaçamentos.
- Aceite: zero HEX fora de `variables.css` (teste com grep); contraste de todos os pares aprovado; fontes servidas localmente, sem requisição externa.
- Commits previstos: 3.

**VK-005 · Sistema de temas Dark/Light**
- Escopo: script anti-flash no `<head>`, `theme.js` (toggle com `aria-pressed`, persistência, acompanha mudanças do sistema enquanto não há escolha manual), transição de 200 ms desligada em reduced-motion.
- Aceite: os 7 critérios do adendo (tema do sistema na 1ª visita, persistência, teclado, sem flash, transição, estado visível, global).
- Testes: unitário de `resolveTheme()`; e2e com `prefers-color-scheme` emulado (dark e light), clique e teclado, reload para persistência, checagem de `data-theme` antes do primeiro paint e com `localStorage` indisponível.
- Commits previstos: 4.

### Épico B — Estrutura

**VK-006 · Header e navegação** (desktop e menu mobile)
- Escopo: logo, menu com âncoras, seletor de tema, faixa quadriculada fixa, skip link, menu mobile (botão com `aria-expanded`, fecha com Esc e ao clicar em link, foco gerenciado), indicador da seção ativa.
- Aceite: navegação completa por teclado; menu mobile funcionando em 360 px; nada ilegível nos dois temas.
- Testes: e2e de teclado e do menu mobile; screenshots 4 larguras × 2 temas.
- Commits previstos: 4.

**VK-007 · Footer e dados de contato centralizados**
- Escopo: footer com endereço, horário, WhatsApp, Instagram e link “Como chegar” (Maps); `whatsapp.js` como fonte única do número e do construtor de links.
- Aceite: todos os links `wa.me` usam o mesmo número (teste); `rel="noopener noreferrer"` em links externos.
- Bloqueio de conteúdo: horário e Instagram confirmados.
- Commits previstos: 3.

### Épico C — Seções

**VK-008 · Hero com bandeira ondulando**
- Escopo: hero da v3; `flag.js` em canvas só na metade direita (empilhado e mais suave no mobile), pausa fora da tela (IntersectionObserver), quadro estático em reduced-motion, considera o DPR da tela e lê a cor dos tokens.
- Aceite: fiel à v3; sem queda de quadros perceptível; CTA “Agendar” abre o WhatsApp com mensagem pronta.
- Testes: e2e de reduced-motion (estático) e do link do CTA; medida do tempo de quadro no Chrome headless.
- Commits previstos: 3.

**VK-009 · Seção “A pista”**
- Escopo: título, texto e estatísticas **só com dados confirmados**.
- Commits previstos: 2.

**VK-010 · Seção “Baterias”**
- Escopo: lista de baterias com “Agendar →” e mensagem específica por bateria.
- Bloqueio de conteúdo: tipos, durações e valores.
- Commits previstos: 2.

**VK-011 · Seção “Lanchonete”**
- Escopo: bloco “Pit stop”: pastéis e bebidas.
- Commits previstos: 1.

**VK-012 · Formulário de orçamento para empresas**
- Escopo: campos da v3; `validators.js` (obrigatórios, WhatsApp com DDD, pilotos de 1 a 200, data não passada, limites de tamanho); erros junto ao campo e resumo com `role="alert"`; dados válidos preservados; estados idle, loading, success e error; trava contra envio duplo; modal “Vamos para o WhatsApp?” acessível (foco preso, Esc, retorno do foco); aviso curto de privacidade com link.
- Aceite: os 11 itens de `TECHNICAL_SPEC` §7 aplicáveis a um formulário sem servidor.
- Testes: unitários dos validadores e de `buildQuoteMessage()` (incluindo caracteres especiais e emoji, com `encodeURIComponent`); e2e do fluxo completo, com a navegação para `wa.me` interceptada.
- Commits previstos: 5.

**VK-013 · Seção “Avaliações”**
- Escopo: nota, total, “Avalie no Google” e 3 avaliações reais (texto, autor e data como no Google, sem edição).
- Bloqueio de conteúdo: avaliações escolhidas e link oficial de avaliação. Sem esse conteúdo, a seção fica fora do ar.
- Commits previstos: 2.

### Épico D — Publicação

**VK-014 · Privacidade e 404**
- Escopo: `privacidade.html` com texto fornecido ou aprovado pela empresa; `404.html` no visual do site.
- Bloqueio de conteúdo: texto de privacidade.
- Commits previstos: 2.

**VK-015 · SEO técnico e metadados**
- Escopo: title e description, Open Graph, favicons, `robots.txt`; `sitemap.xml` e canonical **só com o domínio definido**; JSON-LD `LocalBusiness` só com dados confirmados.
- Commits previstos: 3.

**VK-016 · Pesquisa de domínio** (relatório, sem código)
- Escopo: `docs/DOMAIN_REPORT.md`, seguindo `DOMAIN_RESEARCH.md`. Candidatos iniciais: velocikart.com.br, velocikart.com, velocikartoficial.com.br, velocikartportobelo.com.br, kartvelocikart.com.br.
- Bloqueio: autorização de acesso externo (seção 8). Não compra nem registra nada.
- Commits previstos: 1.

**VK-017 · Auditoria final e hardening**
- Escopo: varredura de acessibilidade (teclado, leitor de tela VoiceOver, contraste), performance, responsividade 4 larguras × 2 temas × todos os estados, recomendação de headers de segurança para o host (CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), Excalidraw final e relatório.
- Commits previstos: 3.

---

## 5. Dependências entre issues

```
VK-001 ─► VK-002 ─► VK-003 ─► VK-004* ─► VK-005 ─► VK-006 ─► VK-007† ─► VK-008 ─► VK-009† ─► VK-010† ─► VK-011 ─► VK-012 ─► VK-013† ─► VK-014† ─► VK-015 ─► VK-017
                                                                                                                                   ▲
VK-016‡ (relatório de domínio; pode ser feito em qualquer momento depois da autorização) ──────────────────────────────────────────┘ (sitemap e canonical)
```
\* depende da autorização das fontes · † depende de conteúdo de negócio · ‡ depende de autorização de acesso externo.

A execução é **estritamente sequencial**, como manda `CLAUDE.md`. Se uma issue marcada com † travar por falta de conteúdo, proponho entregá-la com a seção **oculta**, sem dados inventados, e reabrir quando o conteúdo chegar. Isso só acontece se você autorizar caso a caso.

---

## 6. Plano de segurança

| Ameaça (`SECURITY_MODEL` §7) | Aplicável? | Controle |
|---|---|---|
| XSS e injeção | Sim (campos do formulário) | Nenhum `innerHTML` com dado do usuário; só `textContent`; mensagem com `encodeURIComponent`; CSP `default-src 'self'` com script inline liberado por hash |
| Spam e abuso do formulário | Baixo (sem servidor; o envio é humano, no WhatsApp) | Trava de envio duplo; limites de tamanho; nenhuma URL arbitrária montada a partir dos campos |
| Exposição de segredos | Sim | Zero segredos por design (sem API keys); gitleaks em cada PR; `.gitignore` com `.env*` |
| Dependências comprometidas | Mínimo | Zero dependências de runtime e de teste (salvo autorização) |
| Scripts e links de terceiros | Sim | Sem CDNs, analytics ou embeds; `rel="noopener noreferrer"` em links externos |
| Headers, CORS e cookies | Sim (no deploy) | Sem cookies; headers recomendados documentados em VK-017 para o host |
| CSRF | Não | Não há sessão nem endpoint |
| Conteúdo falso | Sim | Regra C6: nenhum dado sem fonte confirmada; avaliações reais e sem edição |
| Privacidade (LGPD) | Sim | O formulário não guarda dados; aviso de que os dados vão para o WhatsApp da Velocikart; página de privacidade |
| Ambiente do agente | **Sim, agora** | **`.claude/settings.json` ausente**: sandbox, deny-list e rede fechada não estão configurados no projeto |

Revisão de segurança por PR: gitleaks, checklist da tabela acima e checagem da CSP no Chrome (sem violações no console), feita pelo agente `security-engineer` assim que ele existir no ambiente.

---

## 7. Plano de testes

| Camada | Ferramenta (sem instalar) | Cobre |
|---|---|---|
| Unitário | `node --test` | `resolveTheme`, validadores, `buildWhatsAppLink`, `buildQuoteMessage`, normalização de telefone |
| E2E | Chrome headless + DevTools Protocol (WebSocket nativo do Node 26) | Tema: preferência do SO emulada, toggle por clique e teclado, persistência após reload, ausência de flash, `localStorage` bloqueado. Menu mobile. Fluxo do formulário. Reduced-motion. Links do WhatsApp. |
| Visual | Screenshots reais 360/768/1024/1440 × Dark/Light | Comparação com a v3 e anexos do PR |
| Contraste | `scripts/contrast-check.mjs` | Todos os pares de tokens contra WCAG 2.2 AA |
| Estático | `node --check`, grep de HEX fora de `variables.css`, checagem de links internos | Higiene |
| Segurança | gitleaks + checklist da seção 6 + console da CSP | Segredos e XSS |
| Manual | Você valida no preview local; VoiceOver e teclado na VK-017 | Aceite humano |

Cobertura dos temas, critério de aceite do adendo: os itens do §8 do adendo viram casos e2e dedicados na VK-005 e são reexecutados em todas as issues seguintes.
Limitação: não há validador HTML/W3C offline sem instalar nada. Se quiser, autorize o `vnu.jar` (seção 8); sem ele, a validação fica nos testes de DOM.

---

## 8. Necessidades de autorização

| # | O quê | Por quê | Detalhes |
|---|---|---|---|
| A1 | **Restaurar `.claude/` (agentes e `settings.json`)** | Sem os agentes, não há QA e Security independentes; sem o `settings.json`, não há sandbox | Você me envia a pasta, provavelmente oculta e não copiada. **Não vou inventar o conteúdo.** |
| A2 | **Fontes Goldman e Rajdhani** (OFL) | Aprovadas na v3; precisam ficar hospedadas no site | Opção 1: você baixa em fonts.google.com e coloca em `assets/fonts/`. Opção 2: eu baixo, com acesso pontual a `github.com/google/fonts` (só GET, só os 4 arquivos e a licença OFL). |
| A3 | `git init` local (VK-001) | Branches e commits | Local, sem rede |
| A4 | **GitHub**: criar o repositório (nome, privado/público), push de branches, issues e PRs | Fluxo de PR | Hosts `github.com` e `api.github.com`; o `gh` já está autenticado na sua conta. Merge continua proibido. |
| A5 | Pesquisa de domínio (VK-016) | Escolha do domínio | Consultas de leitura só a `rdap.registro.br` (.com.br) e `rdap.verisign.com` (.com), enviando apenas os nomes candidatos |
| A6 | Opcional: `@playwright/test` | Alternativa mais robusta ao harness próprio | Usa o Chrome instalado. **Não é necessário**: o plano base não depende disso. |
| A7 | Opcional: `vnu.jar` (validador W3C) | Validação HTML | Exige Java e download |
| A8 | Uso dos vídeos e fotos da Velocikart | Galeria e hero com imagem real | Confirmar o direito de uso |

---

## 9. Cronograma (meta de 24 h)

Estimativa de trabalho do agente por issue, com o ciclo plano → implementação → preview → PR → QA/Sec. **Não inclui** o tempo de espera pelas suas aprovações.

| Bloco | Issues | Trabalho estimado | Horas acumuladas |
|---|---|---|---|
| Fundação | VK-001 a VK-003 | 2 h 30 | 2 h 30 |
| Base e temas | VK-004 e VK-005 | 3 h | 5 h 30 |
| Estrutura | VK-006 e VK-007 | 2 h 30 | 8 h |
| Seções | VK-008 a VK-013 | 6 h | 14 h |
| Publicação | VK-014, VK-015, VK-017 | 3 h | 17 h |
| Domínio | VK-016 (em paralelo, após A5) | 0 h 45 | — |

- **~17 h de trabalho do agente**, com folga de ~7 h para as aprovações dentro das 24 h. São 17 aprovações de plano e 17 validações de preview: com respostas em até ~10 min, o prazo fecha.
- **O prazo não fecha** se o conteúdo das issues † (horário, baterias, avaliações, privacidade) não chegar até a hora 8. Nesse caso, a alternativa da seção 5 (seção oculta) mantém o ritmo sem inventar nada.
- O prazo é meta, não autorização para pular QA, segurança ou aprovação (README).

---

## 10. Riscos e impedimentos

| Risco | Impacto | Mitigação |
|---|---|---|
| `.claude/` ausente (agentes e sandbox) | **Alto**: QA e Security independentes impossíveis; ambiente sem sandbox | A1, antes da VK-001 |
| Conteúdo de negócio pendente (baterias, avaliações, privacidade, horário) | Alto para o prazo | Pedir tudo agora; seções ocultas como plano B |
| Fontes não autorizadas | Médio: a VK-004 trava | A2; plano B: pilha nativa (Helvetica/Arial), já rejeitada visualmente, portanto só como emergência |
| Muitas aprovações sequenciais × 24 h | Médio | Planos de issue curtos; aprovar em blocos, se você permitir |
| Harness e2e próprio (sem Playwright) | Baixo/médio: código de teste a manter | É pequeno e coberto por testes; A6 como alternativa |
| Dados de terceiros (Buser, Instagram) imprecisos | Médio: informação errada no site | Só publicar o que você confirmar (C5/C6) |
| Direito de uso de imagens | Médio | Nenhuma imagem real sem A8 |
| Domínio indisponível | Baixo | Lista com alternativas em VK-016 |
| Duplicação entre `DESIGN_SYSTEM.md` e `docs/BRAND…` | Baixo | C4: papéis separados e referência cruzada |

---

## Revisão 1 — decisões da responsável (02/12/2026)

**Planejamento aprovado.**

| Item | Decisão | Efeito no backlog |
|---|---|---|
| A1 `.claude/` | Autorizado restaurar | Na VK-001, recriar os 7 agentes listados em `CLAUDE.md` e o `settings.json` conforme `SECURITY_MODEL.md` §3. Agentes novos podem exigir reiniciar a sessão do Claude Code. |
| A2 Fontes | Autorizado baixar | Na VK-004: woff2 Goldman 700 e Rajdhani 500/600/700 (subset latin) via `fonts.googleapis.com` / `fonts.gstatic.com` e a licença OFL de `github.com/google/fonts`. Só GET, temporário. |
| A3 git | Autorizado na pasta existente | VK-001 |
| A4 GitHub | Repositório **público** “Site Velocikart” (slug `site-velocikart`); push, issues e PRs autorizados; merge proibido | VK-001 em diante |
| A5 Domínio | **A responsável fará a pesquisa** | **VK-016 cancelada.** O canonical, o sitemap e as URLs absolutas usam o domínio quando ela informar. |
| Horário | “Conforme o Google”: qua–dom 15h–21h, seg e ter fechado (Instagram oficial e ficha Buser/Google) | VK-007/VK-008. Fica na checklist da proprietária. |
| Instagram | **@velocikart.racing** | VK-007 |
| Pista | O Instagram oficial informa **300 m** de traçado, motores 6,5 HP e 20 anos de tradição. Os 410 m / 15 karts da prefeitura **são descartados**. | VK-009. Checklist da proprietária. |
| Baterias | Valores e durações **em branco**; CTA “Consulte pelo WhatsApp” | VK-010: estrutura pronta, sem tipos ou valores inventados |
| Privacidade | Claude redige o aviso: não há retenção; dados usados só para comunicação, quando a pessoa solicita | VK-014 (rascunho para a proprietária revisar) |
| Publicação | “Site no ar primeiro, ajustes depois com a proprietária” | **Nova VK-018 · Publicação.** O README proíbe deploy pelo agente, então a publicação exige autorização específica ou é feita pela responsável (ativar o GitHub Pages). |
| SEO | Fazer tudo o que for possível para 100% e bom ranqueamento, mas **indexação desligada** até a confirmação com a proprietária | VK-015 ampliada (abaixo) |

### VK-015 ampliada · SEO completo com indexação desligada
- Tudo pronto: HTML semântico, `lang="pt-BR"`, title e description únicos, canonical, Open Graph e Twitter Card, favicons e `site.webmanifest`, JSON-LD `SportsActivityLocation` (endereço, telefone, `openingHoursSpecification`, `sameAs` com o Instagram), `sitemap.xml`, `robots.txt`, 404, imagens com dimensões e alt, fontes com preload, zero JS bloqueante, Core Web Vitals.
- **Interruptor de indexação:** enquanto estiver desligado, `<meta name="robots" content="noindex, nofollow">` em todas as páginas e o `robots.txt` liberado (para o Google conseguir ler o noindex). Ativar = remover a meta e publicar o sitemap. Isso fica documentado em `docs/ATIVACAO_SEO.md`, com a checklist da proprietária, a configuração do Search Console e o vínculo com o Perfil da Empresa no Google.
- Medição: a auditoria de SEO do Lighthouse reprova “a página pode ser indexada” enquanto o noindex estiver ativo, **de propósito**. O 100% é medido numa cópia local com o interruptor ligado. O Lighthouse CLI exige autorização (`npx lighthouse`, pontual, sem ir para o repositório). A alternativa sem instalar nada é você rodar o Lighthouse no DevTools do Chrome.

### Avaliações (VK-013)
A nota “4,4 / 384” vem de uma ficha de ~9 anos e **não será usada**. A seção vai ao ar com o botão “Avalie no Google” e sem nota nem textos até chegarem avaliações reais (checklist da proprietária).

### Sequência atualizada
`VK-001 → 002 → 003 → 004 → 005 → 006 → 007 → 008 → 009 → 010 → 011 → 012 → 013 → 014 → 015 → 017 → 018` (VK-016 cancelada)

### Checklist da proprietária (ajustes depois de no ar)
Horário · dados da pista (300 m, 6,5 HP) · baterias (tipos, durações, valores) · avaliações reais e link oficial de avaliação · aviso de privacidade · fotos e vídeos com direito de uso · domínio · ativação da indexação.

## Revisão 2 — execução em ondas (02/12/2026)

Aprovada pela responsável ("A- sim. B-F1 C-Sim D-Ok"), depois do merge do PR #2 (VK-001 + VK-002) na `main`.

**A. Governança**
- **Ondas em vez de ordem estrita.** Todo PR parte da `main` e nenhum é empilhado.
- **Esqueleto dentro da VK-004.** Arquivos por componente e regiões marcadas no HTML, para que cada issue só toque o que é dela.
- **`whatsapp.js` antecipado da VK-007 para a VK-004.** Junto vem o `business.js`, fonte única dos dados de contato.
- **Status por issue** em `docs/status/VK-XXX.md`. O Tech Lead consolida o `PROJECT_STATUS.md` uma vez por onda.
- **Screenshots** versionados em `docs/screenshots/VK-XXX/`.

**B. Fontes (F1).** Os woff2 com subset latin vêm do Google Fonts (`fonts.googleapis.com` e `fonts.gstatic.com`). A responsável libera os hosts no `settings.json` só durante o download. Origem e SHA-256 ficam registrados em `assets/fonts/FONTES.md`.

**C. v3 × Design System**
- **Cinzas:** valem os do `DESIGN_SYSTEM.md` §3, não os da v3.
- **Acessibilidade acima da v3:**
  - links do footer sublinhados;
  - contorno preto no botão de tema ativo, no Light;
  - alvos de toque de no mínimo 24×24 px;
  - prefixos "Erro:" e "Pronto:" nas mensagens.
- **Mobile**, que a v3 não tem: derivado dos componentes da v3 e aprovado no preview.

**D. Conteúdo**
- **Confirmados:**
  - "Perequê · Porto Belo/SC";
  - "seg e ter fechado";
  - os textos do hero da v3: "Acelere na pista indoor", "Pista coberta, chuva ou sol. Escolha a bateria e agende pelo WhatsApp." e a mensagem padrão do WhatsApp.
- **Pista:** entra sem números até a proprietária confirmar. Texto de apoio: "Kart indoor em pista coberta: dá para correr com chuva ou sol."
- **Baterias:** só o CTA "Consulte pelo WhatsApp".
- **Avaliações:** sem link oficial de avaliação, a seção fica oculta.
- **Formulário:** a capacidade de pilotos continua pendente; o limite é definido no plano da VK-012.
- **Domínio e endereço do site:** pendentes. Precisam ser definidos até a onda 2.

| Onda | Issues (PRs em paralelo) | Começa após |
|---|---|---|
| 0 | VK-003 ‖ VK-004 | merge do #2 ✅ |
| 1 | VK-005, 006, 007, 008, 009, 010, 011, 012, 013, 015 | merge da onda 0 |
| 2 | VK-014 | merge de 005, 006 e 007 |
| 3 | VK-017 | merge de todas |
| — | VK-018 | VK-017 + autorização de publicação |

**Nota (03/12/2026):** o arquivo de tokens chama-se `assets/css/variables.css` (teste: `tests/unit/variables.test.mjs`). O nome `tokens.css` batia com a regra `**/*token*` do sandbox, que protege segredos. Por decisão da responsável, o arquivo foi renomeado e a regra de segurança ficou como estava.
