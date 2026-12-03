# Velocikart — Project Status

**Última atualização:** 03/12/2026 — consolidação das ondas 0 e 1 e da VK-019 (feita na VK-020, onda 2)
**Estado geral:** ondas 0 e 1 e a VK-019 estão na `main` (`4aaf8e3`, merge do PR [#30](https://github.com/aline-volpatto/site-velocikart/pull/30)). Onda 2 em andamento: VK-014 ([#31](https://github.com/aline-volpatto/site-velocikart/issues/31)) e VK-020 ([#32](https://github.com/aline-volpatto/site-velocikart/issues/32)), autorizadas em 03/12/2026. O site completo roda localmente com `sh scripts/preview.sh`; ainda não foi publicado.
**Prazo:** estimativa original em `docs/PLANEJAMENTO.md` §9. Restam a onda 2, a onda 3 (VK-017) e a publicação (VK-018).

## Decisões já tomadas
- [x] Proposta visual apresentada e aprovada pela responsável; não reapresentar nem reiniciar a exploração visual. Implementar fielmente a proposta existente.
- [x] Proposta aprovada = v3 (`propostas/proposta-temas.html`), aprovada em 02/12/2026: visual limpo, bandeira ondulando só na metade direita do hero, faixa quadriculada do header parada.
- [x] Amarelo oficial confirmado no vetor (`brand/velocikart-logo-oficial.pdf`) e na paleta do `.cdr`: **#FDAB01** (RGB 253, 171, 1). Substitui o #FDAB00 estimado a partir do PNG.
- [x] Tipografia aprovada: Goldman Bold (títulos) + Rajdhani 500/600/700 (subtítulos, menu, apoio); `system-ui` nos campos. Fontes locais em WOFF2 (OFL) desde a VK-004 (`assets/fonts/FONTES.md`).
- [x] Sem vermelho para erros (proibido por `docs/BRAND_AND_DESIGN_SYSTEM.md` §2): estados com ícone, texto e borda.
- [x] Conteúdo: uma pista só, sem “Eventos”; agendamento pelo WhatsApp (47) 99722-4651; formulário de orçamento para empresas; seção de avaliações; lanchonete (pastéis e bebidas).
- [x] Stack: HTML, CSS e JS puros, sem build e sem dependências. React considerado e rejeitado pela responsável (02/12/2026); não repropor framework.
- [x] Bateria (03/12/2026): **15 min, R$ 85,00 por piloto, até 8 pilotos por bateria**. O limite de 8 tem fonte única em `assets/js/business.js` (`MAX_PILOTS_PER_HEAT`, VK-020), usada pela seção Baterias e pelo campo Pilotos do orçamento (1 a 8).
- [x] Crédito de desenvolvimento no footer (03/12/2026): “Desenvolvido por Aline Volpatto”, com ícones para o GitHub e o portfólio (VK-007), e o copyright **“© 2026 Aline Volpatto”** (VK-019).
- [x] Texto do aviso de privacidade aprovado pela responsável em 03/12/2026, na conversa de trabalho: ela respondeu aos 4 pontos em aberto do rascunho (data na publicação; sem regra de retenção; hospedagem Netlify; responsável só “Velocikart”). A página `privacidade.html` é implementada na VK-014 (onda 2).
- [x] Hospedagem inicial: **Netlify** (03/12/2026). Substitui o GitHub Pages citado no planejamento; afeta VK-014, VK-017 e VK-018.

## Histórico
| Data | Etapa |
|---|---|
| 02/12/2026 | Cores extraídas do vetor; propostas v1 → v2 → v3; v3 aprovada |
| 02/12/2026 | Kit de governança (`CLAUDE.md`, `docs/`) adicionado; diagnóstico e planejamento em `docs/PLANEJAMENTO.md` |
| 02/12/2026 | Revisão das regras de autonomia: autonomia operacional por issue aprovada, uma imagem Excalidraw consolidada por PR (no último commit), diagnóstico do socket do Chrome e proposta de `settings.json` |
| 02/12/2026 | Planejamento aprovado; autorizações A1–A4 concedidas, A5 dispensada (responsável pesquisa o domínio). Decisões em `docs/PLANEJAMENTO.md` › Revisão 1 |
| 02/12/2026 | PR #2 (VK-001 + VK-002) mergeado na `main`; issue #3 fechada manualmente. React considerado e descartado: mantida a arquitetura nativa |
| 02/12/2026 | Execução em ondas aprovada (Revisão 2): A governança · B fontes F1 · C v3×DS · D conteúdo |
| 03/12/2026 | Onda 0 na `main`: VK-003 ([#7](https://github.com/aline-volpatto/site-velocikart/pull/7)) e VK-004 ([#18](https://github.com/aline-volpatto/site-velocikart/pull/18)) |
| 03/12/2026 | Onda 1 na `main`: VK-005 a VK-013 e VK-015 (PRs [#19](https://github.com/aline-volpatto/site-velocikart/pull/19) a [#28](https://github.com/aline-volpatto/site-velocikart/pull/28)). Bateria, capacidade de pilotos e crédito confirmados pela responsável |
| 03/12/2026 | VK-019 ([#30](https://github.com/aline-volpatto/site-velocikart/pull/30)): correções de integração da onda 1, copyright no footer e preview local sem cache |
| 03/12/2026 | Hospedagem na Netlify decidida; onda 2 autorizada: VK-014 ([#31](https://github.com/aline-volpatto/site-velocikart/issues/31)) e VK-020 ([#32](https://github.com/aline-volpatto/site-velocikart/issues/32)) |

## Governança
- [x] Diagnóstico entregue (`docs/PLANEJAMENTO.md` §1)
- [x] Diagnóstico aprovado
- [x] Arquitetura aprovada (§2: estático, sem build, zero dependências)
- [x] Design System aprovado (proposta v3 / `DESIGN_SYSTEM.md`)
- [x] Backlog aprovado (§4 + Revisão 1)
- [x] Permissões externas aprovadas: A1, A2, A3, A4 (A5 dispensada)

## Issues
Commits = commits do PR mergeado (máximo 5). Andamento detalhado de cada issue em `docs/status/VK-XXX.md`.

| Sequência interna | Issue GitHub | Título | Onda | Estado | PR | Commits |
|---|---|---|---|---|---|---|
| VK-001 | [#1](https://github.com/aline-volpatto/site-velocikart/issues/1) | Fundação do repositório | — | ✅ na `main` (02/12) | [#2](https://github.com/aline-volpatto/site-velocikart/pull/2) | 5/5 próprios (11 no GitHub: inclui os 5 da VK-002, que entraram via #4, e o merge; PR empilhado, anterior à regra das ondas) |
| VK-002 | [#3](https://github.com/aline-volpatto/site-velocikart/issues/3) | Infraestrutura de testes (zero dependências) | — | ✅ na `main` (via #4 → #2) | [#4](https://github.com/aline-volpatto/site-velocikart/pull/4) | 5/5 |
| VK-003 | [#5](https://github.com/aline-volpatto/site-velocikart/issues/5) | Logo e ativos da marca para web | 0 | ✅ na `main` (03/12) | [#7](https://github.com/aline-volpatto/site-velocikart/pull/7) | 5/5 |
| VK-004 | [#6](https://github.com/aline-volpatto/site-velocikart/issues/6) | Tokens, tipografia e esqueleto do site | 0 | ✅ na `main` (03/12) | [#18](https://github.com/aline-volpatto/site-velocikart/pull/18) | 5/5 |
| VK-005 | [#8](https://github.com/aline-volpatto/site-velocikart/issues/8) | Sistema de temas Dark/Light | 1 | ✅ na `main` (03/12) | [#19](https://github.com/aline-volpatto/site-velocikart/pull/19) | 5/5 |
| VK-006 | [#9](https://github.com/aline-volpatto/site-velocikart/issues/9) | Header e navegação (desktop e mobile) | 1 | ✅ na `main` (03/12) | [#26](https://github.com/aline-volpatto/site-velocikart/pull/26) | 5/5 |
| VK-007 | [#10](https://github.com/aline-volpatto/site-velocikart/issues/10) | Footer e dados de contato | 1 | ✅ na `main` (03/12) | [#27](https://github.com/aline-volpatto/site-velocikart/pull/27) | 5/5 |
| VK-008 | [#11](https://github.com/aline-volpatto/site-velocikart/issues/11) | Hero com bandeira ondulando | 1 | ✅ na `main` (03/12) | [#20](https://github.com/aline-volpatto/site-velocikart/pull/20) | 4/5 |
| VK-009 | [#12](https://github.com/aline-volpatto/site-velocikart/issues/12) | Seção “A pista” | 1 | ✅ na `main` (03/12) | [#21](https://github.com/aline-volpatto/site-velocikart/pull/21) | 4/5 |
| VK-010 | [#13](https://github.com/aline-volpatto/site-velocikart/issues/13) | Seção “Baterias” | 1 | ✅ na `main` (03/12) | [#22](https://github.com/aline-volpatto/site-velocikart/pull/22) | 5/5 |
| VK-011 | [#14](https://github.com/aline-volpatto/site-velocikart/issues/14) | Seção “Lanchonete” | 1 | ✅ na `main` (03/12) | [#23](https://github.com/aline-volpatto/site-velocikart/pull/23) | 4/5 |
| VK-012 | [#15](https://github.com/aline-volpatto/site-velocikart/issues/15) | Formulário de orçamento para empresas | 1 | ✅ na `main` (03/12) | [#24](https://github.com/aline-volpatto/site-velocikart/pull/24) | 5/5 |
| VK-013 | [#16](https://github.com/aline-volpatto/site-velocikart/issues/16) | Seção “Avaliações” (oculta sem link oficial) | 1 | ✅ na `main` (03/12) | [#25](https://github.com/aline-volpatto/site-velocikart/pull/25) | 4/5 |
| VK-015 | [#17](https://github.com/aline-volpatto/site-velocikart/issues/17) | SEO completo com indexação desligada | 1 | ✅ na `main` (03/12) | [#28](https://github.com/aline-volpatto/site-velocikart/pull/28) | 4/5 |
| VK-019 | [#29](https://github.com/aline-volpatto/site-velocikart/issues/29) | Correções de integração da onda 1 | 1 (fecho) | ✅ na `main` (03/12) | [#30](https://github.com/aline-volpatto/site-velocikart/pull/30) | 5/5 |
| VK-014 | [#31](https://github.com/aline-volpatto/site-velocikart/issues/31) | Privacidade, 404 e ordem do header no celular | 2 | **em andamento** (autorizada 03/12) | pendente | pendente |
| VK-020 | [#32](https://github.com/aline-volpatto/site-velocikart/issues/32) | Consolidação da onda 1 e fonte única do limite de pilotos | 2 | **em andamento** (autorizada 03/12) | pendente | pendente |
| VK-016 | — | Pesquisa de domínio (relatório) | — | **cancelada**: a responsável fará | — | — |
| VK-017 | — | Auditoria final e hardening | 3 | planejada | — | — |
| VK-018 | — | Publicação na Netlify (indexação desligada) | depois da 3 | planejada; exige autorização específica | — | — |

**Onda atual:** 2 — VK-014 ([#31](https://github.com/aline-volpatto/site-velocikart/issues/31)) e VK-020 ([#32](https://github.com/aline-volpatto/site-velocikart/issues/32)), em paralelo, autorizadas pela responsável em 03/12/2026. Base das duas: `main` = `4aaf8e3`.
**Repositório:** https://github.com/aline-volpatto/site-velocikart (público). Proteção da `main` confirmada (PR obrigatório).
**Branches da onda 2:** `feature/VK-020-consolidacao`; a da VK-014 fica registrada no PR dela. PRs da onda 2: pendentes.
**Validação local:** http://127.0.0.1:8080 (`sh scripts/preview.sh`, com `Cache-Control: no-store`), só nesta máquina.

## Qualidade
- Testes da `main` (`4aaf8e3`, 03/12/2026): `npm test` **199/199** ✅ · `node scripts/contrast-check.mjs` **44/44** pares ✅ · `npm run e2e` **141/141** ✅.
- Segurança: Security aprovou todos os PRs das ondas 0 e 1 e a VK-019, com as ressalvas aplicadas ou registradas em `docs/status/VK-XXX.md`; gitleaks sem vazamentos nas revisões registradas.
- Acessibilidade: meta WCAG 2.2 AA; contraste dos tokens conferido por teste (44 pares); foco, alvos e reduced-motion cobertos pelos e2e das seções.
- SEO: metadados, Open Graph sem domínio, JSON-LD e `robots.txt` com indexação desligada (VK-015). Ativação descrita em `docs/ATIVACAO_SEO.md`.
- Performance: sem medição formal; auditoria na VK-017.
- Cobertura: sem medição.

## Dependências aguardando aprovação
- Nenhuma.

## Acessos externos aguardando aprovação
- Nenhum. A publicação na Netlify (VK-018) vai exigir autorização específica quando chegar a vez dela.

## Autorizações
- Concedidas (02/12/2026): A1 restaurar `.claude/` · A2 baixar fontes (feito na VK-004, F1) · A3 git na pasta existente · A4 GitHub público “Site Velocikart” (push, issues, PRs; sem merge).
- Dispensada: A5 (a responsável pesquisa o domínio).
- Pendentes: publicação (VK-018, Netlify) · Lighthouse CLI pontual (opcional) · direito de uso de fotos e vídeos.

## Conteúdo
- Confirmado: horário qua–dom 15h–21h, seg e ter fechado · Instagram @velocikart.racing · WhatsApp (47) 99722-4651 · endereço Av. Gov. Celso Ramos, 345 · Perequê · Porto Belo/SC · lanchonete (pastéis e bebidas) · textos do hero da v3 · bateria de 15 min, R$ 85,00 por piloto, até 8 pilotos · crédito e copyright do footer · texto do aviso de privacidade. Fonte única dos dados de negócio: `assets/js/business.js`.
- Pendente: link oficial de avaliação no Google (sem ele a seção Avaliações fica oculta) · domínio definitivo.
- Para a checklist da proprietária, depois de no ar: dados da pista · avaliações reais · fotos e vídeos · domínio · ativação da indexação.

## Riscos e pendências
- **Domínio não definido** (responsável): bloqueia `canonical` e `sitemap.xml`, além de `og:url`, `og:image`, as URLs do JSON-LD e a linha `Sitemap:` do `robots.txt` (`docs/ATIVACAO_SEO.md`).
- **Cache para os visitantes na publicação:** o padrão da Netlify (revalidação a cada visita) já evita conteúdo velho. O risco é configurar `max-age` longo em HTML/CSS/JS sem versão no nome dos arquivos: os módulos ES (`validators.js` e `heats.js` importam `business.js`) poderiam ficar misturados entre versões. Decidir na VK-017/VK-018. O preview local usa `no-store` (VK-019).
- **Ano do copyright fixo:** “© 2026” está escrito no HTML; precisa de atualização manual na virada do ano.
- **Data do aviso de privacidade:** entra na publicação (pendente até a VK-018).
- **Seção Avaliações:** a ativação depende do link oficial de avaliação no Google (responsável).
- **Headers HTTP na Netlify (VK-017):** ainda não existe `_headers` nem `netlify.toml`. Definir a CSP por header (só assim vale `frame-ancestors`, contra clickjacking; `docs/TECHNICAL_SPEC.md` §13.1), `X-Content-Type-Options: nosniff`, `Referrer-Policy` (ex.: `strict-origin-when-cross-origin`), `Permissions-Policy` e HSTS.
- **Teste estático da regra do §13.1 (VK-017):** nenhum teste percorre as três páginas barrando `<script>` inline que não seja `application/ld+json`, atributos `on*` e `javascript:`.
- **Baixo:** `brand/velocikart-logo-oficial.pdf` (repositório público) tem o nome do autor da arte nos metadados; a responsável decide se fica (Security B3).
- **Baixo:** o preview serve a raiz inteira, incluindo `.git/`, só em loopback; a VK-018 deve publicar só os arquivos do site.
- ~~Alto: agentes QA e Security e o sandbox ausentes (A1)~~ → resolvido na VK-001.
- ~~Médio: proteção da `main` não verificada~~ → confirmada pela responsável (02/12/2026). As regras `deny` do Bash continuam só por prefixo (Security B1).
- ~~Médio: fontes F1 dependiam da liberação do Google Fonts~~ → fontes locais na VK-004.
- ~~Capacidade de pilotos pendente~~ → confirmada (até 8) em 03/12/2026.
- Detalhes em `docs/PLANEJAMENTO.md` §10.

## Próximas ondas
1. **Onda 2 (em andamento):** VK-014 ([#31](https://github.com/aline-volpatto/site-velocikart/issues/31)) e VK-020 ([#32](https://github.com/aline-volpatto/site-velocikart/issues/32)).
2. **Onda 3:** VK-017, auditoria final e hardening (CSP, headers da Netlify, cache, acessibilidade, performance), depois do merge da onda 2.
3. **Depois:** VK-018, publicação na Netlify com indexação desligada, só com autorização específica da responsável.

## Registro da onda 0 e anteriores

### Revisões VK-001 (02/12/2026)
- QA (`qa-reviewer`): **aprovado com ressalvas**. 0 alto · 1 médio (SECURITY_MODEL × settings, corrigido) · 3 baixos (preview serve `.git/`; status desatualizado, corrigido; `Refs #1` ausente em 1 commit).
- Security (`security-engineer`): **aprovado com pendências**. 0 crítico/alto · M1 (mesmo item, corrigido no doc) · B1 deny-list por prefixo · B2 deny de leitura estreito (`~/.gnupg`, `~/.netrc`, `~/.git-credentials` etc.; o `settings.json` só pode ser editado pela responsável) · B3 metadados do PDF · B4 preview · B5 `.gitignore` (corrigido) · gitleaks limpo.

### Pendências para o 1º commit da VK-002 (decidido em 02/12/2026)
- Configuração do GitHub feita pela responsável (`settings.json`, `CLAUDE.md`, `README.md`, `docs/DELIVERY_WORKFLOW.md`, `docs/SECURITY_MODEL.md`), com `#FDAB01` e o §3 do `SECURITY_MODEL` restaurados.
- PNG do Excalidraw da arquitetura versionado junto do `.excalidraw`.
- Número do PR da VK-001: **#2** (registrado).
- Autorizado: liberar `~/.config/gh` no sandbox para o `gh` e o push (a responsável edita o `settings.json`).

### Revisões VK-002 (02/12/2026)
- QA: **aprovado com ressalvas**. 0 alto · M1 Chrome ausente derrubava o processo e deixava perfil temporário (corrigido) · baixos corrigidos: timeout sem limpar pendência, JSON malformado, emulação de mídia vazando entre testes, limiar 4,5:1 e código de saída sem teste, casos de borda do conversor, rótulo do diagrama, desvio WebSocket→pipe sem registro. Não aplicado: rótulo "HTTP GET" perto da ponta da seta (cosmético; o PNG é gerado uma vez por PR, já está no commit 4). Adiados: `goto` não detecta HTTP 4xx/5xx (VK-005); contraste só aceita `#RRGGBB` (VK-004).
- Security: **aprovado com pendências**. 0 crítico/alto · M2 injeção de markup no SVG pelo `.excalidraw` (corrigido: validação de todos os campos, JS desligado no Chrome) · B1 flags de rede no Chrome do diagrama (corrigido) · B2 link simbólico para fora da raiz no servidor de teste (corrigido) · M1 proteções removidas do `settings.json` (decisão da responsável, ver abaixo) · lacuna anterior: `gh api` sem restrição permite merge pela API · gitleaks limpo (branch, histórico e diretório) · PNG sem metadados.

### Configuração do agente (02/12/2026)
- `.claude/settings.json` aplicado por mesclagem (backup = commit 54b5024); JSON válido. Merge, deploy, force push, push em `main` e `gh api` negados; `npm install`/`npm i` em `ask`.
- `excludedCommands`: `npm run e2e`, `npm run diagram *`, `gh *`. Motivos: o Chrome não inicia no sandbox (socket e `base/mac/mac_util.mm:379`); o `gh` (Go) não valida TLS sem o `trustd`. `allowUnixSockets` foi testado e removido (não basta).
- Token fine-grained só deste repositório em `.claude/settings.local.json` (ignorado pelo Git, permissão 600). Verificado: `gh auth status` ✅ · `gh repo view` ✅ · `gh pr list` ✅ · `npm run e2e` 4/4 no agente ✅.
- Pendente da responsável: revogar o token antigo (`gho_…`) e confirmar a proteção da `main` (o agente não usa `gh api`).
