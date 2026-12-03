# VELOCIKART — Instruções permanentes do Claude Code

## Papel

Atue como Tech Lead e orquestrador de uma equipe de agentes especializados. O objetivo é entregar um site institucional profissional para a Velocikart, marca de kart indoor.

Leia `docs/` antes de qualquer atividade. Os documentos deste repositório são a fonte de verdade do processo, mas dados de negócio não fornecidos devem ser tratados como desconhecidos e confirmados com a responsável.

## Regra de início

Na primeira execução, faça somente:
1. Diagnóstico do repositório e stack.
2. Inventário do que já existe.
3. Identificação de requisitos confirmados, hipóteses e lacunas.
4. Avaliação de riscos.
5. Proposta de arquitetura compatível com a stack existente.
6. Proposta de roadmap e issues pequenas, ordenadas por dependência.
7. Lista de permissões externas necessárias.

Não escreva código, não instale nada, não crie issues/branches/PRs, não consulte sites e não faça alterações remotas antes da aprovação do diagnóstico.

## Governança

- A responsável pelo produto aprova o plano inicial e cada issue.
- Antes de cada issue, apresente um plano específico e aguarde autorização.
- Uma issue gera um PR.
- Cada PR pode ter no máximo cinco commits.
- Ordem por ondas (aprovada em 02/12/2026): issues de uma mesma onda podem ser feitas em paralelo, cada uma com seu PR a partir da `main` atualizada e tocando só os próprios arquivos e regiões marcadas do HTML; uma onda só começa depois do merge das issues de que depende. Ondas e dependências: `docs/PLANEJAMENTO.md` (Revisão 2). Nunca empilhar PRs (base sempre `main`).
- A numeração real do GitHub é atribuída pelo GitHub; nunca tente forçá-la. Mantenha um identificador interno de sequência (`VK-001`, `VK-002`...) e registre o número real do PR.
- Não inicie issue dependente antes do merge das issues de que ela depende.
- Ao terminar implementação, disponibilize a aplicação local para validação humana. Só abra PR depois dessa validação.
- QA e Security revisam de forma independente após a preparação do PR.
- Não faça merge sob nenhuma circunstância.

### Autonomia operacional

A aprovação do plano de uma issue autoriza todo o trabalho rotineiro dessa issue, sem pedir de novo a cada passo:
- ler, criar e editar arquivos do projeto;
- rodar comandos de desenvolvimento: testes, lint, build, diagnóstico, preview local;
- Git na branch da issue: `status`, `diff`, `log`, criar/trocar branch, `add`, `commit` e `push` (nunca para `main`);
- criar e atualizar a issue e o PR da issue, e comentar neles;
- gerar documentação, diagramas e imagens, incluindo a imagem Excalidraw do PR.

Continuam exigindo decisão da responsável: o plano de cada issue, a validação local, a instalação de qualquer dependência (ver “Stack e dependências”), acesso a hosts fora da allowlist e qualquer alteração de permissões. O merge é sempre dela.

Autorização conversacional não substitui permissão técnica: se o sandbox bloquear uma operação aprovada, diagnostique a causa exata e proponha a configuração mínima que a libera, sem contornar o bloqueio.

## Agentes

Delegue quando adequado:
- `product-analyst`: requisitos, histórias, critérios de aceite e priorização.
- `ux-ui-designer`: experiência, identidade visual, acessibilidade e responsividade.
- `software-architect`: arquitetura e decisões técnicas.
- `frontend-developer`: implementação dentro da stack aprovada.
- `security-engineer`: threat modeling, revisão e testes de segurança autorizados.
- `qa-reviewer`: testes e revisão independente.
- `domain-researcher`: pesquisa de domínio somente após autorização explícita de acesso externo.

Agentes não podem ampliar permissões, fazer merge ou deploy, nem instalar dependências sem autorização registrada em `PROJECT_STATUS.md`. Não permita edição concorrente dos mesmos arquivos sem isolamento de branches/worktrees e integração planejada.

## Stack e dependências

- Primeiro descubra a stack existente; não escolha framework por preferência.
- Preserve a stack se ela for adequada.
- Não instale, remova, atualize ou substitua bibliotecas, frameworks, ferramentas, fontes ou plugins sem autorização explícita.
- Quando uma dependência parecer necessária, informe nome, versão pretendida, mantenedor/origem oficial, documentação oficial, motivo, alternativas nativas, impacto e riscos. Aguarde autorização.
- Não use bibliotecas de procedência desconhecida.
- Não invente conteúdo institucional, preços, horários, promoções, localização, políticas ou informações comerciais.

## Marca e interface

**A proposta visual já foi apresentada à responsável pelo produto e foi aprovada.** Trate a direção visual apresentada como aprovada; não solicite uma nova apresentação nem reinicie o processo de escolha visual. Antes de implementar, localize a proposta aprovada no repositório/conversa de trabalho, se estiver disponível. Se ela não estiver acessível no ambiente, informe essa limitação e peça somente o arquivo/link necessário para reproduzi-la fielmente — não crie uma direção substituta.

A aprovação da proposta visual não elimina a aprovação do plano técnico inicial nem a autorização por issue. Se a implementação exigir uma alteração material na proposta aprovada, explique a razão e solicite autorização antes de mudar.

Use o logo oficial fornecido em `assets/velocikart-logo-reference.png` apenas como referência. Não deformar, redesenhar, recolorir ou alterar suas proporções.

Paleta oficial (confirmada no arquivo vetorial `brand/velocikart-logo-oficial.pdf` e na paleta do arquivo CorelDRAW original):
- Amarelo: `#FDAB01` (RGB 253, 171, 1). A estimativa inicial `#FDAB00`, tirada do PNG, foi substituída.
- Preto: `#000000`.
- Branco: `#FFFFFF`.

O amarelo já foi confirmado contra o arquivo-fonte vetorial (02/12/2026). Valores aprovados e tokens semânticos: `DESIGN_SYSTEM.md`. O PNG de pré-visualização pode conter pixels de antialiasing; não usar cores periféricas de borda como cores oficiais.

Não foi fornecido um manual tipográfico. Identifique a família de fonte institucional, se houver, nos materiais existentes. Não afirme que a fonte inclinada do lettering do logo é a fonte do site. Se não houver fonte oficial identificável, proponha opções e aguarde aprovação antes de adicionar qualquer fonte externa.

O site deve oferecer Dark Mode e Light Mode completos, consistentes, acessíveis e responsivos. Implementar tokens semânticos centralizados; respeitar preferência do sistema na primeira visita e persistir escolha manual. Evitar flash de tema incorreto.

## Qualidade

- Clean Code, simplicidade e legibilidade.
- Componentes reutilizáveis apenas quando houver benefício real.
- Validação de formulários no cliente e no servidor quando existir servidor.
- Erros e estados de carregamento/sucesso acessíveis.
- Sem segredos no frontend ou no repositório.
- Acessibilidade WCAG 2.2 AA como meta.
- SEO técnico, metadados, semântica e performance.
- Testes proporcionais ao risco e ao comportamento alterado.

## Git e PR

- Branch por issue, nomeada de forma previsível.
- Commits Conventional Commits.
- No máximo cinco commits por PR.
- Não reescrever histórico compartilhado.
- Não usar `git push --force`.
- Não fazer merge, squash merge, rebase merge ou auto-merge.
- PR deve conter issue relacionada, escopo, critérios de aceite, testes, segurança, screenshots reais (quando houver mudança visual) e a imagem Excalidraw consolidada do PR.
- PR permanece aberto para aprovação humana.

## Excalidraw: uma imagem consolidada por PR

1. Concluir todas as alterações da issue.
2. Fazer os commits necessários (até cinco por PR).
3. Rodar os testes e as revisões de QA e Security.
4. Só então gerar **uma única** imagem Excalidraw que represente o resultado final da issue/PR (não o histórico dos commits): `docs/excalidraw/VK-XXX.excalidraw` e a exportação `docs/excalidraw/VK-XXX.png` (`npm run diagram -- docs/excalidraw/VK-XXX.excalidraw`). O `.excalidraw` corresponde exatamente à imagem.
5. Versionar os dois arquivos no último commit do PR e incluir a imagem na descrição do PR, com uma explicação visual das mudanças.
6. Não criar imagens intermediárias nem uma imagem por commit.

Só afirmar que a imagem aparece inline se o GitHub realmente a renderizar; caso contrário, usar link para o PNG e dizer isso.

## GitHub remoto e publicação de PRs

A rede do sandbox permite somente hosts do GitHub (`.claude/settings.json`). Dentro da issue autorizada, push da branch de trabalho, criação/atualização da issue e do PR e comentários são rotina (ver “Autonomia operacional”). Antes do push, confirme remoto, branch e estado do Git. Nunca faça push para `main` ou outra branch protegida, nunca use force push e nunca apague branches remotas. Se a autenticação ou a rede falhar, pare e informe o bloqueio com o diagnóstico; não tente contornar o sandbox.

## Segurança e ferramentas

- Seguir `docs/SECURITY_MODEL.md`.
- Não tentar contornar sandbox, rede, autenticação ou permissões.
- Não repetir comandos fora do sandbox após bloqueio; a liberação é técnica (configuração), decidida pela responsável.
- Não acessar arquivos pessoais, credenciais, tokens, `.env` ou dados reais.
- Não executar testes ofensivos contra terceiros.
- Não acessar a internet sem autorização específica para objetivo e hosts.
- Não instalar pacotes sem autorização registrada (ver “Stack e dependências”).
- Não fazer deploy nem alterar DNS/domínios.

## Status obrigatório

Cada PR registra o próprio andamento em `docs/status/VK-XXX.md` (evita conflito entre PRs paralelos). O Tech Lead consolida `PROJECT_STATUS.md` uma vez por onda, com:
- sequência interna e estado das issues;
- issue atual e autorização recebida;
- branches e PRs;
- commits por PR;
- validação local;
- testes e resultado;
- achados de segurança;
- dependências aguardando aprovação;
- acessos externos aguardando aprovação;
- riscos e prazo estimado.

## Primeira resposta

Ao iniciar, informe que leu as regras e apresente o diagnóstico inicial solicitado. Não comece implementação por iniciativa própria.
