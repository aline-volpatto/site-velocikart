# Velocikart — Project Status

**Última atualização:** 02/12/2026 — diagnóstico e planejamento técnico concluídos (Fase 0/1)
**Prazo-alvo:** 24 horas. Estimativa: ~17 h de trabalho do agente + tempo de aprovações (ver `docs/PLANEJAMENTO.md` §9)
**Estado geral:** VK-001 **validada pela responsável** (02/12/2026). Próximo passo: reiniciar o Claude Code dentro da pasta do projeto (carrega agentes e sandbox), depois abrir o PR e acionar QA e Security.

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
| VK-001 | [#1](https://github.com/aline-volpatto/site-velocikart/issues/1) | Fundação do repositório | validada localmente · PR a abrir | — | — | 4/5 |
| VK-002 | — | Infraestrutura de testes (zero dependências) | planejada | VK-001 | — | 0/5 |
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

**Issue atual:** VK-001 (autorizada em 02/12/2026), na branch `feature/VK-001-fundacao`.
**Repositório:** https://github.com/aline-volpatto/site-velocikart (público). `main` = estado inicial (37f7d4b).
**Branches / PRs:** `feature/VK-001-fundacao` (4 commits); PR ainda não aberto.
**Validação local:** http://127.0.0.1:8080 (`sh scripts/preview.sh`), só nesta máquina.

## Qualidade
- Testes VK-001 (02/12/2026): preview HTTP 200 com `noindex` ✅ · `settings.json` JSON válido ✅ · 7 agentes com frontmatter ✅ · Excalidraw JSON válido ✅ · cor antiga ausente das definições ✅ · nenhum arquivo pesado ou sensível versionado ✅
- Cobertura: —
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
- **Alto:** agentes QA e Security e o sandbox ausentes (A1).
- **Alto para o prazo:** conteúdo de negócio pendente.
- **Médio:** fontes sem autorização (bloqueia VK-004); muitas aprovações sequenciais dentro de 24 h.
- Detalhes em `docs/PLANEJAMENTO.md` §10.

## Próxima ação
Na nova sessão (iniciada na pasta do projeto): commitar este status, push de `feature/VK-001-fundacao`, abrir o PR (template `docs/PR_TEMPLATE.md`, `Closes #1`), acionar `qa-reviewer` e `security-engineer`. Nunca fazer merge.
