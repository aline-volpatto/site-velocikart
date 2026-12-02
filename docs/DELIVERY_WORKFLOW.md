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
2. Aguardar autorização explícita.
3. Criar branch e implementar somente o escopo.
4. Rodar testes disponíveis.
5. Iniciar servidor local e fornecer instruções/URL acessível.
6. Aguardar validação humana.
7. Após aprovação, preparar PR.
8. Incluir issue, critérios, testes, segurança, screenshots reais e Excalidraw.
9. Executar revisão independente de QA e Segurança.
10. Corrigir falhas e atualizar o PR.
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
- Abrir somente depois de aprovação do preview.
- PR deve permanecer aberto.
- Nunca fazer merge nem ativar auto-merge.
- Descrição deve conter o Excalidraw editável e imagens reais de antes/depois quando houver mudança visual.

## Estado
Atualizar `PROJECT_STATUS.md` ao fim de cada etapa e antes de encerrar a sessão.


## GitHub remoto: push, issues, PRs e Excalidraw

A rede do sandbox permite somente os hosts GitHub listados em `.claude/settings.json`. Isso não equivale a autorização irrestrita para executar ações remotas.

### Ações permitidas mediante aprovação
- Consultar repositório, issues e PRs.
- Fazer push da branch de trabalho da issue atual.
- Criar issues e PRs após autorização da responsável.
- Comentar em issues/PRs para registrar resultados, após autorização.

Antes de push: confirmar `git remote -v`, branch atual, repositório esperado, `git status` e que a branch não é protegida. Nunca fazer push para `main`, `master`, `production` ou outra branch protegida. Nunca usar force push.

### Excalidraw na descrição do PR
Para cada PR com alteração visual:
1. Versionar o arquivo editável `.excalidraw`.
2. Exportar PNG real do diagrama/comparação antes e depois, usando ferramenta já disponível e autorizada.
3. Incluir os arquivos no repositório, por exemplo em `docs/excalidraw/VK-XXX/`.
4. Inserir na descrição do PR links para o arquivo editável e para o PNG. Quando o repositório permitir que o GitHub renderize a imagem por URL raw, usar uma imagem Markdown apontando para o PNG da branch.
5. Se o repositório for privado ou o GitHub não renderizar a URL como imagem inline, incluir link clicável para o PNG e informar que a imagem não ficou anexada inline. Não inventar URLs de anexos nem usar endpoints não documentados. Se for necessário anexar pela interface web, pedir autorização/ação humana.

A GitHub CLI não oferece uma operação oficial universal para anexar qualquer arquivo binário diretamente ao corpo de um PR em todos os cenários. O agente deve distinguir claramente imagem versionada com link, imagem renderizada inline e anexo nativo do GitHub.
