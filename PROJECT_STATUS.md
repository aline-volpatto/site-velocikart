# Velocikart — Project Status

**Última atualização:** 02/12/2026 — VK-002 (#3) implementada, 4/5 commits; aguardando validação local
**Prazo-alvo:** 24 horas. Estimativa: ~17 h de trabalho do agente + tempo de aprovações (ver `docs/PLANEJAMENTO.md` §9)
**Estado geral:** VK-001 validada pela responsável e aprovada por QA e Security (com ressalvas, 02/12/2026). Push feito e PR [#2](https://github.com/aline-volpatto/site-velocikart/pull/2) aberto pela responsável; aguarda aprovação humana.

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
| 02/12/2026 | Planejamento aprovado; autorizações A1–A4 concedidas, A5 dispensada (responsável pesquisa o domínio). Decisões em `docs/PLANEJAMENTO.md` › Revisão 1 |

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
| VK-001 | [#1](https://github.com/aline-volpatto/site-velocikart/issues/1) | Fundação do repositório | QA ✅ · Security ✅ · PR aberto, aguardando aprovação | — | [#2](https://github.com/aline-volpatto/site-velocikart/pull/2) | 5/5 |
| VK-002 | [#3](https://github.com/aline-volpatto/site-velocikart/issues/3) | Infraestrutura de testes (zero dependências) | implementada; aguardando validação local | VK-001 | — | 4/5 |
| VK-003 | — | Logo e ativos da marca para web | planejada | VK-002 | — | 0/5 |
| VK-004 | — | Tokens, base e tipografia | planejada | VK-003, A2 | — | 0/5 |
| VK-005 | — | Sistema de temas Dark/Light | planejada | VK-004 | — | 0/5 |
| VK-006 | — | Header e navegação (desktop e mobile) | planejada | VK-005 | — | 0/5 |
| VK-007 | — | Footer e dados de contato centralizados | planejada | VK-006, conteúdo | — | 0/5 |
| VK-008 | — | Hero com bandeira ondulando | planejada | VK-007 | — | 0/5 |
| VK-009 | — | Seção “A pista” | planejada | VK-008, conteúdo | — | 0/5 |
| VK-010 | — | Seção “Baterias” | planejada | VK-009, conteúdo | — | 0/5 |
| VK-011 | — | Seção “Lanchonete” | planejada | VK-010 | — | 0/5 |
| VK-012 | — | Formulário de orçamento para empresas | planejada | VK-011 | — | 0/5 |
| VK-013 | — | Seção “Avaliações” | planejada | VK-012, conteúdo | — | 0/5 |
| VK-014 | — | Privacidade e 404 | planejada | VK-013, conteúdo | — | 0/5 |
| VK-015 | — | SEO completo com indexação desligada | planejada | VK-014 (domínio informado pela responsável) | — | 0/5 |
| VK-016 | — | Pesquisa de domínio (relatório) | **cancelada**: a responsável fará | — | — | — |
| VK-017 | — | Auditoria final e hardening | planejada | VK-015 | — | 0/5 |
| VK-018 | — | Publicação (GitHub Pages, indexação desligada) | planejada | VK-017 + autorização específica de publicação | — | 0/5 |

**Issue atual:** VK-002 (autorizada em 02/12/2026), issue #3, na branch `feature/VK-002-testes`, criada a partir de `feature/VK-001-fundacao` porque o PR #2 ainda não teve merge (PR empilhado).
**Repositório:** https://github.com/aline-volpatto/site-velocikart (público). `main` = estado inicial (37f7d4b).
**Branches / PRs:** `feature/VK-001-fundacao` (5/5 commits, limite atingido), enviada ao `origin` → PR [#2](https://github.com/aline-volpatto/site-velocikart/pull/2), aberto em 02/12/2026. O push pelo sandbox falha: o helper de credencial do git é o `gh`, e o sandbox bloqueia a leitura de `~/.config/gh`. Push e PR ficam com a responsável.
**Branch VK-002:** `feature/VK-002-testes`, 4/5 commits, ainda não enviada.
**Validação local:** http://127.0.0.1:8080 (`sh scripts/preview.sh`), só nesta máquina.

## Qualidade
- Testes VK-001 (02/12/2026): preview HTTP 200 com `noindex` ✅ · `settings.json` JSON válido ✅ · 7 agentes com frontmatter ✅ · Excalidraw JSON válido ✅ · cor antiga ausente das definições ✅ · nenhum arquivo pesado ou sensível versionado ✅
- Testes VK-002 (02/12/2026): `npm test` 14/14 ✅ · `npm run contrast` 32/32 pares ✅ · `npm run e2e` 4/4 ✅ (rodado pela responsável com `!`, porque o sandbox bloqueia porta local e o Chrome) · PNG do Excalidraw gerado e conferido visualmente ✅
- Cobertura: — (sem medição; `node --test --experimental-test-coverage` disponível se for útil)
- Segurança: `.claude/settings.json` restaurado (VK-001). gitleaks 8.30.1 (`/opt/homebrew/bin/gitleaks`; o de `~/.local/bin` é x86_64 e não roda neste arm64): `git` (4 commits) e `dir`: **no leaks found** ✅.
- Acessibilidade: contraste dos tokens aprovados medido na fase de proposta (todos ≥ 4,5:1 para texto; amarelo sobre branco 1,91:1 só como preenchimento).
- SEO: —
- Performance: —

## Autorizações
- Concedidas (02/12/2026): A1 restaurar `.claude/` · A2 baixar fontes · A3 git na pasta existente · A4 GitHub público “Site Velocikart” (push, issues, PRs; sem merge).
- Dispensada: A5 (a responsável pesquisa o domínio).
- Pendentes: publicação (VK-018) · Lighthouse CLI pontual (opcional) · direito de uso de fotos e vídeos.

## Conteúdo
- Confirmado: horário qua–dom 15h–21h (Google/Instagram) · Instagram @velocikart.racing · WhatsApp (47) 99722-4651 · endereço Av. Gov. Celso Ramos, 345 · lanchonete (pastéis e bebidas).
- Para a checklist da proprietária, depois de no ar: dados da pista (300 m, 6,5 HP) · baterias · avaliações reais · aviso de privacidade (rascunho do Claude) · fotos e vídeos · domínio · ativação da indexação.

## Riscos e bloqueios
- ~~Alto: agentes QA e Security e o sandbox ausentes (A1)~~ → resolvido na VK-001.
- **Médio:** proteção da branch `main` no GitHub não verificada; as regras `deny` do Bash são só por prefixo (Security B1).
- **Baixo:** `brand/velocikart-logo-oficial.pdf` (repositório público) tem o nome do autor da arte nos metadados; a responsável decide se fica (Security B3).
- **Baixo:** o preview serve a raiz inteira, incluindo `.git/`, só em loopback; a VK-018 deve publicar só os arquivos do site.
- **Alto para o prazo:** conteúdo de negócio pendente.
- **Médio:** fontes sem autorização (bloqueia VK-004); muitas aprovações sequenciais dentro de 24 h.
- Detalhes em `docs/PLANEJAMENTO.md` §10.

## Revisões VK-001 (02/12/2026)
- QA (`qa-reviewer`): **aprovado com ressalvas**. 0 alto · 1 médio (SECURITY_MODEL × settings, corrigido) · 3 baixos (preview serve `.git/`; status desatualizado, corrigido; `Refs #1` ausente em 1 commit).
- Security (`security-engineer`): **aprovado com pendências**. 0 crítico/alto · M1 (mesmo item, corrigido no doc) · B1 deny-list por prefixo · B2 deny de leitura estreito (`~/.gnupg`, `~/.netrc`, `~/.git-credentials` etc.; o `settings.json` só pode ser editado pela responsável) · B3 metadados do PDF · B4 preview · B5 `.gitignore` (corrigido) · gitleaks limpo.

## Pendências para o 1º commit da VK-002 (decidido em 02/12/2026)
- Configuração do GitHub feita pela responsável (`settings.json`, `CLAUDE.md`, `README.md`, `docs/DELIVERY_WORKFLOW.md`, `docs/SECURITY_MODEL.md`), com `#FDAB01` e o §3 do `SECURITY_MODEL` restaurados.
- PNG do Excalidraw da arquitetura versionado junto do `.excalidraw`.
- Número do PR da VK-001: **#2** (registrado).
- Autorizado: liberar `~/.config/gh` no sandbox para o `gh` e o push (a responsável edita o `settings.json`).

## Pendências de configuração (decisão da responsável)
- `allowLocalBinding: true` saiu do `settings.json`: sem ele o agente não roda e2e nem preview.
- Proteções que saíram do `settings.json` em relação à VK-001: deny de `git rebase`, `gh repo delete`, `gh repo edit`, `npx`, `npm update`, `--force-with-lease`; `blockWritesOutsideWorkingDirectories`; ask de `curl`/`wget`.
- `gh` usa token do Keychain com escopos amplos (`repo`, `workflow`, `gist`); sugestão: token fine-grained só deste repositório em `.claude/settings.local.json`.
- O npm tenta consultar `registry.npmjs.org` (aviso de atualização); o sandbox bloqueia. Pode ser desligado com `npm config set update-notifier false`.

## Próxima ação
VK-002: validação local da responsável → revisões independentes de QA e Security → push e PR (base `feature/VK-001-fundacao`, empilhado sobre o #2). Nunca fazer merge.
