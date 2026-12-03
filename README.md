# Velocikart — Claude Code Engineering Kit

Este pacote configura instruções de projeto, agentes especializados, políticas de segurança e especificações técnicas iniciais para o desenvolvimento do site Velocikart.

## Conteúdo

- `CLAUDE.md`: regras globais e fluxo de trabalho do coordenador.
- `.claude/agents/`: agentes especializados carregados pelo Claude Code.
- `.claude/settings.json`: permissões e sandbox conservadores.
- `docs/TECHNICAL_SPEC.md`: especificação técnica do produto.
- `docs/BRAND_AND_DESIGN_SYSTEM.md`: identidade visual, tokens e temas.
- `docs/DELIVERY_WORKFLOW.md`: ciclo obrigatório issue → plano → implementação → validação local → PR → QA.
- `docs/SECURITY_MODEL.md`: limites de segurança e autorizações.
- `docs/DOMAIN_RESEARCH.md`: procedimento de pesquisa de domínio.
- `docs/ISSUE_TEMPLATE.md`: modelo de issue.
- `docs/PR_TEMPLATE.md`: modelo de pull request.
- `assets/velocikart-logo-reference.png`: referência visual do logo enviado.

## Como instalar no repositório

1. Faça backup de arquivos `.claude/`, `CLAUDE.md` e `docs/` que já existam.
2. Extraia o conteúdo deste pacote na raiz do repositório Velocikart.
3. Preserve e mescle configurações existentes; não sobrescreva políticas da empresa sem revisão.
4. Abra o terminal na raiz do repositório e execute `claude`.
5. Comece com a mensagem:

   > Leia o CLAUDE.md e todos os documentos de governança. Faça somente o diagnóstico inicial do repositório, inventário de requisitos e plano de trabalho. Não edite código, não instale dependências, não crie issues/branches/PRs e não acesse a internet. Apresente o relatório e aguarde minha autorização.

## Segurança — leia antes de usar

O sandbox interno do Claude Code limita comandos shell, mas não isola automaticamente todas as ferramentas. Ferramentas internas de leitura/edição, MCPs, hooks e integrações podem operar fora do sandbox de Bash. Para isolamento forte, use também uma VM ou container dedicado, com somente o clone do repositório montado.

O arquivo `.claude/settings.json` é uma configuração inicial conservadora, não uma garantia independente de segurança. Confirme a configuração efetiva com `/status`, `/sandbox` e testes de isolamento. Se o sandbox não iniciar, a configuração pede falha em vez de execução sem isolamento.

A rede está fechada para comandos sandboxed por padrão. Quando uma etapa autorizada exigir GitHub, domínio ou consulta de registro, avalie e autorize somente o host necessário, por tempo limitado. Não habilite navegação irrestrita.

## Testes e scripts (sem dependências)

Requer Node 22 ou mais recente e o Google Chrome instalado (outro caminho: variável `CHROME_PATH`). Nada é instalado.

| Comando | O que faz |
|---|---|
| `npm test` | Testes unitários (`node --test`, em `tests/unit/`) |
| `npm run e2e` | Testes no Chrome headless via DevTools Protocol (`tests/e2e/`), com servidor só em 127.0.0.1 |
| `npm run contrast` | Contraste WCAG dos pares de `tests/contrast-pairs.json` nos dois temas, com os valores lidos de `assets/css/variables.css` |
| `npm run diagram -- <arquivo.excalidraw>` | Exporta o diagrama em PNG ao lado do arquivo (ex.: `npm run diagram -- docs/excalidraw/VK-002.excalidraw`) |

`npm run e2e` inclui `tests/e2e/fonts.test.mjs`, que exige as fontes em `assets/fonts/` (`goldman-700.woff2` e `rajdhani-{500,600,700}.woff2`).

No Claude Code, `npm run e2e` e `npm run diagram` rodam fora do sandbox (`sandbox.excludedCommands`), porque o Chrome não inicia dentro dele no macOS (ver `docs/SECURITY_MODEL.md` §3).

## Limites permanentes

- Nunca fazer merge.
- Nunca fazer deploy.
- Nunca comprar/registrar domínio nem alterar DNS.
- Nunca instalar/atualizar dependências sem autorização explícita.
- Nunca ultrapassar cinco commits por PR.
- Nunca iniciar a issue seguinte sem aprovação da issue atual.
- Nunca abrir PR antes da validação local da responsável pelo produto.
- Nunca declarar testes ou cobertura que não foram realmente executados.

## Importante sobre o prazo

O prazo de 24 horas é uma meta. Não é autorização para remover etapas de qualidade, segurança ou aprovação. O primeiro passo é avaliar o escopo real do repositório.


## GitHub remoto

A configuração libera somente hosts do GitHub. Depois da aprovação do plano de uma issue, push da branch da issue, issue, PR e comentários são rotina; merge, deploy e push em `main` continuam bloqueados. Cada PR leva uma única imagem Excalidraw consolidada, gerada depois de todos os commits e revisões (`docs/DELIVERY_WORKFLOW.md`).
