# Velocikart — Project Status

**Última atualização:** 02/12/2026 — onda 0 (VK-003 ‖ VK-004) em andamento
**Prazo-alvo:** 24 horas. Estimativa: ~17 h de trabalho do agente + tempo de aprovações (ver `docs/PLANEJAMENTO.md` §9)
**Estado geral:** VK-001 e VK-002 na `main` (PR [#2](https://github.com/aline-volpatto/site-velocikart/pull/2), merge commit `f002c89`, 02/12/2026 23:09 UTC). Execução em ondas aprovada (`docs/PLANEJAMENTO.md` › Revisão 2); onda 0 em andamento.

## Decisões já tomadas
- [x] Proposta visual apresentada e aprovada pela responsável; não reapresentar nem reiniciar a exploração visual. Implementar fielmente a proposta existente.
- [x] Proposta aprovada = v3 (`propostas/proposta-temas.html`), aprovada em 02/12/2026: visual limpo, bandeira ondulando só na metade direita do hero, faixa quadriculada do header parada.
- [x] Amarelo oficial confirmado no vetor (`brand/velocikart-logo-oficial.pdf`) e na paleta do `.cdr`: **#FDAB01** (RGB 253, 171, 1). Substitui o #FDAB00 estimado a partir do PNG.
- [x] Tipografia aprovada: Goldman Bold (títulos) + Rajdhani 500/600/700 (subtítulos, menu, apoio); `system-ui` nos campos. Instalação dos arquivos ainda depende da autorização A2.
- [x] Sem vermelho para erros (proibido por `docs/BRAND_AND_DESIGN_SYSTEM.md` §2): estados com ícone, texto e borda.
- [x] Conteúdo: uma pista só, sem “Eventos”; agendamento pelo WhatsApp (47) 99722-4651; formulário de orçamento para empresas; seção de avaliações; lanchonete (pastéis e bebidas).

## Histórico
| Data | Etapa |
|---|---|
| 02/12/2026 | Cores extraídas do vetor; propostas v1 → v2 → v3; v3 aprovada |
| 02/12/2026 | Kit de governança (`CLAUDE.md`, `docs/`) adicionado; diagnóstico e planejamento em `docs/PLANEJAMENTO.md` |
| 02/12/2026 | Revisão das regras de autonomia: autonomia operacional por issue aprovada, uma imagem Excalidraw consolidada por PR (no último commit), diagnóstico do socket do Chrome e proposta de `settings.json` |
| 02/12/2026 | Planejamento aprovado; autorizações A1–A4 concedidas, A5 dispensada (responsável pesquisa o domínio). Decisões em `docs/PLANEJAMENTO.md` › Revisão 1 |
| 02/12/2026 | PR #2 (VK-001 + VK-002) mergeado na `main`; issue #3 fechada manualmente. React considerado e descartado: mantida a arquitetura nativa |
| 02/12/2026 | Execução em ondas aprovada (Revisão 2): A governança · B fontes F1 · C v3×DS · D conteúdo |

## Governança
- [x] Diagnóstico entregue (`docs/PLANEJAMENTO.md` §1)
- [x] Diagnóstico aprovado
- [x] Arquitetura aprovada (§2: estático, sem build, zero dependências)
- [x] Design System aprovado (proposta v3 / `DESIGN_SYSTEM.md`)
- [x] Backlog aprovado (§4 + Revisão 1)
- [x] Permissões externas aprovadas: A1, A2, A3, A4 (A5 dispensada)

## Issues
| Sequência interna | Issue GitHub | Título | Estado | Dependências | PR | Commits |
|---|---|---|---|---|---|---|
| VK-001 | [#1](https://github.com/aline-volpatto/site-velocikart/issues/1) | Fundação do repositório | ✅ na `main` | — | [#2](https://github.com/aline-volpatto/site-velocikart/pull/2) | 5/5 |
| VK-002 | [#3](https://github.com/aline-volpatto/site-velocikart/issues/3) | Infraestrutura de testes (zero dependências) | ✅ na `main` (via #4 → #2) | VK-001 | [#4](https://github.com/aline-volpatto/site-velocikart/pull/4) | 5/5 |
| VK-003 | [#5](https://github.com/aline-volpatto/site-velocikart/issues/5) | Logo e ativos da marca para web | **onda 0 · em implementação** | — | — | 0/5 |
| VK-004 | [#6](https://github.com/aline-volpatto/site-velocikart/issues/6) | Tokens, tipografia e esqueleto do site | **onda 0 · em implementação** | A2 (F1) | — | 0/5 |
| VK-005 | — | Sistema de temas Dark/Light | onda 1 | VK-004 | — | 0/5 |
| VK-006 | — | Header e navegação (desktop e mobile) | onda 1 | VK-003, VK-004 | — | 0/5 |
| VK-007 | — | Footer e dados de contato | onda 1 | VK-003, VK-004 | — | 0/5 |
| VK-008 | — | Hero com bandeira ondulando | onda 1 | VK-004 | — | 0/5 |
| VK-009 | — | Seção “A pista” (sem números) | onda 1 | VK-004 | — | 0/5 |
| VK-010 | — | Seção “Baterias” (só CTA) | onda 1 | VK-004 | — | 0/5 |
| VK-011 | — | Seção “Lanchonete” | onda 1 | VK-004 | — | 0/5 |
| VK-012 | — | Formulário de orçamento para empresas | onda 1 | VK-004; capacidade de pilotos | — | 0/5 |
| VK-013 | — | Seção “Avaliações” (oculta sem link oficial) | onda 1 | VK-004 | — | 0/5 |
| VK-014 | — | Privacidade e 404 | onda 2 | VK-005, 006, 007; domínio | — | 0/5 |
| VK-015 | — | SEO completo com indexação desligada | onda 1 | VK-003, VK-004 | — | 0/5 |
| VK-016 | — | Pesquisa de domínio (relatório) | **cancelada**: a responsável fará | — | — | — |
| VK-017 | — | Auditoria final e hardening | onda 3 | todas | — | 0/5 |
| VK-018 | — | Publicação (GitHub Pages, indexação desligada) | planejada | VK-017 + autorização específica de publicação | — | 0/5 |

**Onda atual:** 0 — VK-003 (#5) e VK-004 (#6), autorizadas em 02/12/2026 (Revisão 2).
**Repositório:** https://github.com/aline-volpatto/site-velocikart (público). `main` = `f002c89`. Proteção da `main` confirmada (PR obrigatório).
**Branches:** `feature/VK-003-logo-ativos` (worktree isolada do agente) · `feature/VK-004-base` (pasta principal). Ambas a partir de `origin/main`. Andamento detalhado em `docs/status/VK-XXX.md`.
**Validação local:** http://127.0.0.1:8080 (`sh scripts/preview.sh`), só nesta máquina.

## Qualidade
- Testes VK-001 (02/12/2026): preview HTTP 200 com `noindex` ✅ · `settings.json` JSON válido ✅ · 7 agentes com frontmatter ✅ · Excalidraw JSON válido ✅ · cor antiga ausente das definições ✅ · nenhum arquivo pesado ou sensível versionado ✅
- Testes VK-002 após as correções (02/12/2026): `npm test` 21/21 ✅ · `npm run e2e` a reexecutar pela responsável
- Testes VK-002 antes das correções (02/12/2026): `npm test` 14/14 ✅ · `npm run contrast` 32/32 pares ✅ · `npm run e2e` 4/4 ✅ (rodado pela responsável com `!`, porque o sandbox bloqueia porta local e o Chrome) · PNG do Excalidraw gerado e conferido visualmente ✅
- Cobertura: — (sem medição; `node --test --experimental-test-coverage` disponível se for útil)
- Segurança: `.claude/settings.json` restaurado (VK-001). gitleaks 8.30.1 (`/opt/homebrew/bin/gitleaks`; o de `~/.local/bin` é x86_64 e não roda neste arm64): `git` (4 commits) e `dir`: **no leaks found** ✅.
- Acessibilidade: contraste dos tokens aprovados medido na fase de proposta (todos ≥ 4,5:1 para texto; amarelo sobre branco 1,91:1 só como preenchimento).
- SEO: —
- Performance: —

## Autorizações
- Concedidas (02/12/2026): A1 restaurar `.claude/` · A2 baixar fontes · A3 git na pasta existente · A4 GitHub público “Site Velocikart” (push, issues, PRs; sem merge).
- Dispensada: A5 (a responsável pesquisa o domínio).
- A2 (fontes) na forma F1: aguardando a liberação temporária dos hosts do Google Fonts no `settings.json` (feita pela responsável).
- Pendentes: publicação (VK-018) · Lighthouse CLI pontual (opcional) · direito de uso de fotos e vídeos.

## Conteúdo
- Confirmado: horário qua–dom 15h–21h, seg e ter fechado · Instagram @velocikart.racing · WhatsApp (47) 99722-4651 · endereço Av. Gov. Celso Ramos, 345 · Perequê · Porto Belo/SC · lanchonete (pastéis e bebidas) · textos do hero da v3 (Revisão 2).
- Pendente: capacidade máxima de pilotos (VK-012) · link oficial de avaliação no Google (VK-013; sem ele a seção fica oculta) · domínio (até a onda 2).
- Para a checklist da proprietária, depois de no ar: dados da pista (300 m, 6,5 HP) · baterias · avaliações reais · aviso de privacidade (rascunho do Claude) · fotos e vídeos · domínio · ativação da indexação.

## Riscos e bloqueios
- ~~Alto: agentes QA e Security e o sandbox ausentes (A1)~~ → resolvido na VK-001.
- ~~Médio: proteção da `main` não verificada~~ → confirmada pela responsável (02/12/2026). As regras `deny` do Bash continuam só por prefixo (Security B1).
- **Baixo:** `brand/velocikart-logo-oficial.pdf` (repositório público) tem o nome do autor da arte nos metadados; a responsável decide se fica (Security B3).
- **Baixo:** o preview serve a raiz inteira, incluindo `.git/`, só em loopback; a VK-018 deve publicar só os arquivos do site.
- **Alto para o prazo:** conteúdo de negócio pendente.
- **Médio:** fontes (F1) dependem de a responsável liberar `fonts.googleapis.com` e `fonts.gstatic.com` no `settings.json`; fila de validação humana na onda 1 (até 10 PRs).
- Detalhes em `docs/PLANEJAMENTO.md` §10.

## Revisões VK-001 (02/12/2026)
- QA (`qa-reviewer`): **aprovado com ressalvas**. 0 alto · 1 médio (SECURITY_MODEL × settings, corrigido) · 3 baixos (preview serve `.git/`; status desatualizado, corrigido; `Refs #1` ausente em 1 commit).
- Security (`security-engineer`): **aprovado com pendências**. 0 crítico/alto · M1 (mesmo item, corrigido no doc) · B1 deny-list por prefixo · B2 deny de leitura estreito (`~/.gnupg`, `~/.netrc`, `~/.git-credentials` etc.; o `settings.json` só pode ser editado pela responsável) · B3 metadados do PDF · B4 preview · B5 `.gitignore` (corrigido) · gitleaks limpo.

## Pendências para o 1º commit da VK-002 (decidido em 02/12/2026)
- Configuração do GitHub feita pela responsável (`settings.json`, `CLAUDE.md`, `README.md`, `docs/DELIVERY_WORKFLOW.md`, `docs/SECURITY_MODEL.md`), com `#FDAB01` e o §3 do `SECURITY_MODEL` restaurados.
- PNG do Excalidraw da arquitetura versionado junto do `.excalidraw`.
- Número do PR da VK-001: **#2** (registrado).
- Autorizado: liberar `~/.config/gh` no sandbox para o `gh` e o push (a responsável edita o `settings.json`).

## Revisões VK-002 (02/12/2026)
- QA: **aprovado com ressalvas**. 0 alto · M1 Chrome ausente derrubava o processo e deixava perfil temporário (corrigido) · baixos corrigidos: timeout sem limpar pendência, JSON malformado, emulação de mídia vazando entre testes, limiar 4,5:1 e código de saída sem teste, casos de borda do conversor, rótulo do diagrama, desvio WebSocket→pipe sem registro. Não aplicado: rótulo "HTTP GET" perto da ponta da seta (cosmético; o PNG é gerado uma vez por PR, já está no commit 4). Adiados: `goto` não detecta HTTP 4xx/5xx (VK-005); contraste só aceita `#RRGGBB` (VK-004).
- Security: **aprovado com pendências**. 0 crítico/alto · M2 injeção de markup no SVG pelo `.excalidraw` (corrigido: validação de todos os campos, JS desligado no Chrome) · B1 flags de rede no Chrome do diagrama (corrigido) · B2 link simbólico para fora da raiz no servidor de teste (corrigido) · M1 proteções removidas do `settings.json` (decisão da responsável, ver abaixo) · lacuna anterior: `gh api` sem restrição permite merge pela API · gitleaks limpo (branch, histórico e diretório) · PNG sem metadados.

## Configuração do agente (02/12/2026)
- `.claude/settings.json` aplicado por mesclagem (backup = commit 54b5024); JSON válido. Merge, deploy, force push, push em `main` e `gh api` negados; `npm install`/`npm i` em `ask`.
- `excludedCommands`: `npm run e2e`, `npm run diagram *`, `gh *`. Motivos: o Chrome não inicia no sandbox (socket e `base/mac/mac_util.mm:379`); o `gh` (Go) não valida TLS sem o `trustd`. `allowUnixSockets` foi testado e removido (não basta).
- Token fine-grained só deste repositório em `.claude/settings.local.json` (ignorado pelo Git, permissão 600). Verificado: `gh auth status` ✅ · `gh repo view` ✅ · `gh pr list` ✅ · `npm run e2e` 4/4 no agente ✅.
- Pendente da responsável: revogar o token antigo (`gho_…`) e confirmar a proteção da `main` (o agente não usa `gh api`).

## Próxima ação
Onda 0 em andamento: VK-003 (agente em worktree) e VK-004 (pasta principal). Ao terminar: testes, QA e Security, Excalidraw, validação local da responsável e, depois dela, os PRs. A onda 1 começa após o merge das duas.
