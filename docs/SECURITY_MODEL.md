# Modelo de Segurança e Autorizações

## 1. Princípio

Menor privilégio, sandbox obrigatório, rede fechada por padrão, dados mínimos e aprovação humana para ações externas ou irreversíveis.

## 2. Limite do sandbox Claude Code

O sandbox embutido do Claude Code envolve comandos shell, mas não automaticamente todas as ferramentas internas. Read/Edit/Write, ferramentas web, MCPs, hooks e plugins podem executar fora do sandbox Bash.

Para isolamento real:
- Executar Claude Code dentro de VM ou container dedicado.
- Montar somente o clone do repositório.
- Não montar home directory, pastas pessoais, SSH agent ou diretórios de credenciais.
- Usar credenciais GitHub com escopo mínimo e expiração, fornecidas por mecanismo seguro.
- Bloquear rede no nível do container/VM; liberar somente hosts específicos e temporariamente.
- Não compartilhar `.env` nem dados de clientes.
- Revisar MCPs, plugins e hooks; não habilitar integrações não aprovadas.

## 3. Configuração de projeto

`.claude/settings.json` habilita sandbox, falha se indisponível e desabilita retry fora do sandbox. A lista de domínios permitidos contém somente `github.com` e `api.github.com`, liberados pela autorização A4 (push de branches, issues e PRs; merge continua proibido). Qualquer outro host exige autorização específica.

Compatibilidade: a opção `permissions.blockWritesOutsideWorkingDirectories` requer Claude Code v2.1.314 ou posterior. Ela está habilitada desde a VK-001, validada na versão instalada (2.1.334, em 02/12/2026). A opção de bloquear leituras fora do diretório de trabalho também depende de versão compatível.

Limitação conhecida: as regras `deny` do Bash comparam prefixos de comando e não substituem a proteção da branch `main` no GitHub, que é a barreira efetiva contra merge.

Confirme:
- `/status`
- `/sandbox`
- `claude doctor`

Faça teste de escrita fora do projeto e teste de rede bloqueada conforme documentação oficial. Não aceite retry sem sandbox.

## 4. Acesso à internet

Por padrão:
- Sem navegação geral.
- Sem consultas externas.
- Sem downloads.
- Sem chamadas a APIs externas.

Exceções somente após autorização específica:
- Objetivo da consulta.
- Host/domínio exato.
- Dados que serão enviados.
- Duração/escopo.
- Responsável pela autorização.

A pesquisa de domínio pode exigir consulta a registradores. Autorizar apenas os hosts necessários, sem registrar ou comprar.

GitHub:
- Abertura de issues/PRs e comentários requer acesso externo e credenciais.
- Solicitar autorização específica para o host e a ação.
- Não ampliar para outros hosts.
- Merge continua proibido mesmo se a rede estiver autorizada.

## 5. Dependências

Nenhuma instalação, atualização ou remoção sem autorização explícita. A solicitação deve conter:
- Nome e versão.
- Fonte oficial/mantenedor.
- Documentação oficial.
- Necessidade.
- Alternativa sem dependência.
- Impacto e riscos.
- Comando exato que seria executado.

## 6. Ações sempre proibidas

- Merge/auto-merge.
- Deploy/publicação.
- Compra/registro/transferência de domínio.
- Alteração de DNS.
- Alteração de produção.
- Acesso a credenciais, dados pessoais ou arquivos fora do projeto.
- Testes contra sistemas externos não autorizados.
- Force push e comandos destrutivos.
- Instalação sem autorização.

## 7. Threat model inicial

Ativos:
- Repositório e cadeia de dependências.
- Dados enviados por formulários.
- Credenciais e tokens.
- Domínio e reputação da marca.
- Conteúdo e imagens.
- Disponibilidade e integridade do site.

Ameaças a avaliar conforme escopo:
- XSS e injeção.
- CSRF quando houver sessão/autenticação.
- Spam e abuso de formulários.
- Exposição acidental de dados/segredos.
- Dependências comprometidas.
- Configuração incorreta de headers/CORS/cookies.
- Links e scripts de terceiros.
- Conteúdo falso ou dados comerciais incorretos.

## 8. Incidentes e bloqueios

Ao detectar segredo exposto, vulnerabilidade crítica/alta ou acesso inesperado:
1. Interromper a ação afetada.
2. Não copiar o segredo para logs.
3. Informar a responsável.
4. Registrar evidência sanitizada.
5. Propor mitigação.
6. Aguardar autorização quando houver alteração de credenciais/serviços.
