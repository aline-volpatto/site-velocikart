# Fluxo de entrega — Velocikart

## Fase 0 — Descoberta (sem escrita de código)
- Inventariar repositório.
- Identificar stack, scripts, dependências, testes e deploy existente.
- Ler materiais de marca.
- Identificar lacunas.
- Apresentar arquitetura e roadmap.
- Solicitar aprovação do plano inicial.

## Fase 1 — Backlog
- Criar épicos e quebrá-los em issues pequenas.
- IDs internos `VK-001`, `VK-002`, `VK-003`...
- Dependências explícitas.
- Uma issue = um PR.
- Máximo cinco commits por PR.
- Ordenação topológica respeitando dependências.
- Não confundir IDs internos com números automáticos do GitHub.

## Fase 2 — Ciclo por issue
1. Apresentar plano da issue.
2. Aguardar autorização explícita da responsável. A partir daqui, as operações rotineiras da issue não pedem nova autorização (`CLAUDE.md` › Autonomia operacional).
3. Criar a issue no GitHub (se ainda não existir) e a branch; implementar somente o escopo.
4. Rodar os testes disponíveis.
5. Iniciar o servidor local e fornecer instruções/URL acessível.
6. Aguardar validação humana.
7. Fazer os commits restantes (até cinco por PR, contando o último).
8. Executar revisão independente de QA e Segurança; corrigir os achados.
9. Gerar a imagem Excalidraw consolidada do PR e versioná-la no último commit (ver “Excalidraw”).
10. Fazer push da branch e abrir o PR com issue, critérios, testes, segurança, screenshots reais (quando houver mudança visual) e a imagem consolidada.
11. Entregar link do PR e relatório de uma linha.
12. Apresentar plano da próxima issue e aguardar autorização.

## Branches e commits
- Branch sugerida: `feature/VK-001-home-hero`.
- Commit Conventional Commits.
- No máximo cinco commits no PR.
- Não usar force push.
- Não reescrever histórico compartilhado.

## Preview local
O agente deve:
- Descobrir o comando de desenvolvimento já existente.
- Não instalar ferramentas para criar preview.
- Informar URL e porta reais.
- Se a URL só for acessível na máquina local, dizer isso explicitamente.
- Para acesso remoto, solicitar autorização e usar apenas mecanismo aprovado.
- Não expor servidor de desenvolvimento publicamente por padrão.

## PR
- Abrir somente depois da validação local pela responsável.
- PR deve permanecer aberto.
- Nunca fazer merge nem ativar auto-merge.
- Descrição segue `docs/PR_TEMPLATE.md`: imagem Excalidraw consolidada com explicação visual e, quando houver mudança visual, screenshots reais de antes/depois.

## Estado
Cada issue atualiza `docs/status/VK-XXX.md` ao fim de cada etapa. O Tech Lead consolida `PROJECT_STATUS.md` uma vez por onda e antes de encerrar a sessão.

## Execução em ondas

- Issues da mesma onda rodam em paralelo, cada uma numa worktree isolada criada pelo Claude Code (`.claude/worktrees/`, fora do Git) e com PR próprio a partir da `main`.
- Cada issue só edita os próprios arquivos e a própria região marcada (`<!-- @region VK-0XX nome:start/end -->`) das páginas HTML.
- A responsável valida e faz o merge na ordem que quiser dentro da onda. A onda seguinte parte da `main` atualizada.
- Depois de cada onda: rodada de integração na `main` (`npm test`, `npm run e2e`, `npm run contrast`).


## GitHub remoto: push, issues, PRs e Excalidraw

A rede do sandbox permite somente os hosts GitHub listados em `.claude/settings.json`.

### Operações rotineiras (autorizadas pela aprovação do plano da issue)
- Consultar repositório, issues e PRs.
- Criar e atualizar a issue da etapa; comentar para registrar resultados.
- Fazer push da branch de trabalho da issue atual (`feature/VK-XXX-*`).
- Abrir e atualizar o PR da issue.

Antes de push: confirmar `git remote -v`, branch atual, repositório esperado e `git status`. Nunca fazer push para `main`, `master`, `production` ou outra branch protegida, nunca usar force push e nunca apagar branch remota.

### Excalidraw: uma imagem consolidada por PR
1. Concluir todas as alterações da issue e fazer os commits necessários (até cinco por PR).
2. Rodar os testes e as revisões de QA e Security.
3. Só então desenhar **uma única** imagem que represente o resultado final da issue/PR, e não o histórico dos commits: `docs/excalidraw/VK-XXX.excalidraw`.
4. Exportar com `npm run diagram -- docs/excalidraw/VK-XXX.excalidraw` (gera `VK-XXX.png`). O `.excalidraw` corresponde exatamente ao PNG.
5. Versionar os dois arquivos no **último** commit do PR.
6. Na descrição do PR, incluir a imagem (Markdown apontando para o PNG na branch: `https://github.com/<dono>/<repo>/blob/<branch>/docs/excalidraw/VK-XXX.png?raw=true`) e uma explicação visual das mudanças.
7. Não criar imagens intermediárias nem uma imagem por commit.

Diagramas de referência permanentes (ex.: `docs/excalidraw/arquitetura.excalidraw`) só são atualizados quando a issue muda o que eles representam, e então entram na mesma regra (último commit).

Se o GitHub não renderizar a imagem inline (por exemplo, repositório privado), incluir link clicável para o PNG e informar isso. Não inventar URLs de anexos nem usar endpoints não documentados; anexo pela interface web é ação da responsável.
